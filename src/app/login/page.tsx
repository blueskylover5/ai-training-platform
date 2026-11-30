import type { Metadata } from "next";
import { siteConfig } from "@/config";
import { AccountPage } from "../_components/account-page";

export const metadata: Metadata = {
  title: `Log in · ${siteConfig.shortName}`,
  robots: { index: false, follow: true },
};

export default function LogInPage({ searchParams }: PageProps<"/login">) {
  return <AccountPage mode="login" searchParams={searchParams} />;
}
