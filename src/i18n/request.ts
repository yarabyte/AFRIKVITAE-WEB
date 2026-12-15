import { getRequestConfig } from "next-intl/server";

import { routing } from "@/i18n/routing";

/**
 * Locale sans segment [locale] : français par défaut.
 * L'anglais est préparé (messages/en.json) ; bascule cookie/locale plus tard.
 */
export default getRequestConfig(async () => {
  const locale = routing.defaultLocale;
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
