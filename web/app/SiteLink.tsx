"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useSyncExternalStore, type ComponentProps } from "react";
import { siteHref, type Lang } from "./i18n-copy";

const subscribe = () => () => {};
const onClient = () => true;
const onServer = () => false;

/** Static pages also serve unprefixed URLs via rewrites. Keep an explicit language
 * in the initial HTML, then follow the browser's URL style once hydrated. */
export default function SiteLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const { lang } = useParams<{ lang: Lang }>();
  const pathname = usePathname();
  const hydrated = useSyncExternalStore(subscribe, onClient, onServer);
  return <Link {...props} href={siteHref(hydrated ? pathname : `/${lang}`, href)} />;
}
