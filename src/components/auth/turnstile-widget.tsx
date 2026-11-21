'use client';

import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: string | HTMLElement,
        params: {
          sitekey: string;
          action?: string;
          callback?: (token: string) => void;
          'error-callback'?: (error?: unknown) => void;
          'expired-callback'?: () => void;
          theme?: 'light' | 'dark' | 'auto';
          size?: 'normal' | 'flexible' | 'compact';
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
      getResponse: (widgetId?: string) => string | undefined;
    };
  }
}

export interface TurnstileWidgetRef {
  reset: () => void;
}

interface TurnstileWidgetProps {
  action?: string;
  onVerify: (token: string) => void;
  onExpire?: () => void;
  onError?: (error?: unknown) => void;
  className?: string;
}

export const TurnstileWidget = forwardRef<TurnstileWidgetRef, TurnstileWidgetProps>(
  ({ action, onVerify, onExpire, onError, className = '' }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const widgetIdRef = useRef<string | null>(null);
    const onVerifyRef = useRef(onVerify);
    const onExpireRef = useRef(onExpire);
    const onErrorRef = useRef(onError);

    useEffect(() => {
      onVerifyRef.current = onVerify;
      onExpireRef.current = onExpire;
      onErrorRef.current = onError;
    });
    const [scriptLoaded, setScriptLoaded] = useState(false);

    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!;

    useImperativeHandle(ref, () => ({
      reset: () => {
        if (widgetIdRef.current && window.turnstile) {
          try {
            window.turnstile.reset(widgetIdRef.current);
          } catch {
            // ignore reset errors
          }
        }
      },
    }));

    // 1. Tải script Cloudflare Turnstile explicit nếu chưa tồn tại
    useEffect(() => {
      if (typeof window === 'undefined') return;

      if (window.turnstile) {
        setScriptLoaded(true);
        return;
      }

      const scriptId = 'cf-turnstile-script';
      let script = document.getElementById(scriptId) as HTMLScriptElement | null;

      if (!script) {
        script = document.createElement('script');
        script.id = scriptId;
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.onload = () => setScriptLoaded(true);
        document.head.appendChild(script);
      } else {
        const onLoad = () => setScriptLoaded(true);
        script.addEventListener('load', onLoad);
        return () => script?.removeEventListener('load', onLoad);
      }
    }, []);

    // 2. Render widget khi script và container DOM đã sẵn sàng
    useEffect(() => {
      if (!scriptLoaded || !containerRef.current || !window.turnstile) return;

      try {
        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          action,
          theme: 'auto',
          size: 'flexible',
          callback: (token: string) => onVerifyRef.current(token),
          'expired-callback': () => onExpireRef.current?.(),
          'error-callback': (err?: unknown) => onErrorRef.current?.(err),
        });
      } catch {
        // ignore render error
      }

      return () => {
        if (widgetIdRef.current && window.turnstile) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {
            // ignore
          }
        }
        widgetIdRef.current = null;
      };
    }, [scriptLoaded, siteKey, action]); // không đưa callback vào đây

    return (
      <div className={`w-full flex justify-center my-3 ${className}`}>
        <div ref={containerRef} className="cf-turnstile min-h-[65px] w-full max-w-[300px]" />
      </div>
    );
  }
);

TurnstileWidget.displayName = 'TurnstileWidget';
