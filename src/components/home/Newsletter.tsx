'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { submitNewsletter } from '@/actions/contact';
import { useTranslations, useLocale } from 'next-intl';
import { localizePath } from '@/lib/i18nRouting';

export default function Newsletter({ config }: { config?: any }) {
  const t = useTranslations('Home');
  const locale = useLocale();
  const router = useRouter();
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [sanitizedTitle, setSanitizedTitle] = useState('');

  useEffect(() => {
    import('dompurify').then((m) => {
      setSanitizedTitle(m.default.sanitize(config?.title || t.raw('newsletter_title')));
    });
  }, [config?.title, t]);

  const getResponsiveVars = (baseKey: string, defaultSizes: { m: string; t: string; d: string }) => {
    return {
      '--sz-m': config?.[`${baseKey}_SIZE_MOBILE`] || defaultSizes.m,
      '--sz-t': config?.[`${baseKey}_SIZE_TABLET`] || defaultSizes.t,
      '--sz-d': config?.[`${baseKey}_SIZE_DESKTOP`] || defaultSizes.d,
    } as React.CSSProperties;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus('loading');
    setMessage('');

    const formData = new FormData(e.currentTarget);
    formData.set('locale', locale);
    const res = await submitNewsletter(formData);

    if (res.error) {
      setStatus('error');
      setMessage(res.error);
    } else if (res.success) {
      setStatus('success');
      setMessage(res.message || t('success_msg'));
      e.currentTarget.reset();
      router.push(localizePath('/thank-you?pending=1', locale));
    }
  };

  return (
    <div className="w-full border-t border-stone-200 py-8 sm:py-10 bg-white font-sans">
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-stone-50 border border-stone-200 rounded-2xl p-6 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 sm:gap-8 shadow-xs">
          {/* Left Side: Text */}
          <div className="flex-1 text-center md:text-left">
            <h2
              className="font-extrabold text-stone-900 mb-2 [&>span]:text-[#e11d48] text-[length:var(--sz-m)] md:text-[length:var(--sz-t)] lg:text-[length:var(--sz-d)]"
              style={getResponsiveVars('title', { m: '22px', t: '24px', d: '26px' })}
              dangerouslySetInnerHTML={{ __html: sanitizedTitle || '' }}
            />
            <p className="text-stone-600 text-sm">{t('newsletter_desc')}</p>
          </div>

          {/* Right Side: Form */}
          <div className="flex-1 w-full max-w-lg">
            {status === 'success' ? (
              <div className="bg-emerald-50 text-emerald-700 p-4 rounded-xl border border-emerald-200 text-sm font-semibold">
                {message}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col w-full gap-2">
                <div className="flex w-full shadow-xs rounded-xl overflow-hidden border border-stone-300 focus-within:border-[#e11d48] bg-white transition-colors">
                  <input
                    type="email"
                    name="email"
                    placeholder={t('email_placeholder')}
                    className="flex-1 bg-transparent px-4 py-3 h-12 text-sm text-stone-800 outline-none placeholder:text-stone-400"
                    required
                  />
                  <button
                    type="submit"
                    disabled={status === 'loading'}
                    className="bg-[#e11d48] hover:bg-rose-700 text-white font-bold px-6 sm:px-8 h-12 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap text-xs sm:text-sm uppercase tracking-wider"
                  >
                    {status === 'loading' ? '...' : t('subscribe')}
                  </button>
                </div>
                {status === 'error' && (
                  <div className="text-[#e11d48] text-xs font-medium mt-1">{message}</div>
                )}
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
