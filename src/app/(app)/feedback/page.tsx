import type { Metadata } from "next";
import { FeedbackForm } from "@/components/feedback/FeedbackForm";

export const metadata: Metadata = { title: "Geri bildirim" };

export default function FeedbackPage() {
  return (
    <>
      <div className="page-head">
        <h1>Geri bildirim</h1>
        <p>Oyunu birlikte geliştirelim. Yazdığını yalnızca yönetici görür.</p>
      </div>
      <section className="panel panel-narrow">
        <FeedbackForm />
      </section>
    </>
  );
}
