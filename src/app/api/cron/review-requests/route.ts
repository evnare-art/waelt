import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { sendReviewRequestEmail } from '@/lib/mailer';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    // SECURITY: always require the secret (sent by the Netlify Scheduled Function).
    // If CRON_SECRET is not configured, the endpoint is disabled.
    const authHeader = request.headers.get('authorization');
    if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Default delay is 7 days
    const delayDays = 7;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - delayDays);

    // Find orders that were delivered more than 7 days ago and haven't received a review request
    const eligibleOrders = await prisma.order.findMany({
      where: {
        status: 'DELIVERED',
        reviewRequestSent: false,
        deliveredAt: {
          lte: cutoffDate
        }
      },
      include: {
        user: true,
        orderItems: {
          include: {
            product: true
          }
        }
      },
      take: 50 // process in batches of 50 to avoid timeouts
    });

    if (eligibleOrders.length === 0) {
      return NextResponse.json({ success: true, message: 'No eligible orders found' });
    }

    const storeUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://waeltishop.com';
    let processedCount = 0;

    for (const order of eligibleOrders) {
      if (order.user?.email) {
        // Resolve customer name and order locale
        let orderLocale: 'fr' | 'de' = 'fr';
        let userName = '';
        if (order.destinationAddress) {
          try {
            const addr = typeof order.destinationAddress === 'string' ? JSON.parse(order.destinationAddress) : order.destinationAddress;
            if (addr?.locale === 'de') {
              orderLocale = 'de';
            }
            const b = addr?.billing || addr?.shipping;
            if (b?.firstName) {
              userName = `${b.firstName} ${b.lastName || ''}`.trim();
            }
          } catch (e) {}
        }
        if (!userName) {
          userName = orderLocale === 'de' ? 'Kundin / Kunde' : 'Client(e)';
        }
        await sendReviewRequestEmail(order, order.user.email, userName, storeUrl, orderLocale);

        // Update database
        await prisma.order.update({
          where: { id: order.id },
          data: { reviewRequestSent: true }
        });
        processedCount++;
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: `Successfully sent ${processedCount} review requests.` 
    });
  } catch (error: any) {
    console.error('Error processing review requests:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
