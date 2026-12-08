import { Metadata } from "next";
import { connection } from "next/server";
import { Rebuilding } from "@/shared/components/rebuilding";

export const metadata: Metadata = {
  title: "Quản lý Dịch vụ - ELC Admin",
};

export default async function ServicesPage() {
  await connection();
  return <Rebuilding name="Dịch vụ" />;
}
