import type { Metadata } from "next";
import { siteConfig } from "@/config";
import { AccountPage } from "../_components/account-page";

export const metadata: Metadata = {
  title: `Create your account · ${siteConfig.shortName}`,
  robots: { index: false, follow: true },
};

export default function SignUpPage({ searchParams }: PageProps<"/signup">) {
  return <AccountPage mode="signup" searchParams={searchParams} />;
}
