import Chrome from "@/components/Chrome";
import Footer from "@/components/Footer";
import ContactButton from "@/components/ContactButton";
import ContactForm from "@/components/ContactForm";
import { EMAIL } from "@/lib/contact";

export const metadata = {
  title: "Contact",
  description:
    "Get in touch with Nicholas Gray for project enquiries, collaborations or a full case-study walk-through. Based in London.",
  alternates: { canonical: "/contact" },
};

// Restrained, matches the About tone. The form posts to /api/contact (Resend).
export default function ContactPage() {
  return (
    <>
      <Chrome active={null} />
      <main className="contact wrap" id="main">
        <section className="chero">
          <h1 className="clede r now">Let's make something considered.</h1>
          <p className="csub r now d1">
            For project enquiries, collaborations, or a full case-study walk-through — the quickest
            way to reach me is email.
          </p>
          <div className="cactions r now d2">
            <ContactButton className="cbtn">Copy email</ContactButton>
            <a className="cbtn ghost" href={"mailto:" + EMAIL}>
              {EMAIL}
            </a>
          </div>

          <ContactForm />

          <p className="cnote">Based in London · available for select contract & studio work.</p>
        </section>
      </main>
      <Footer />
    </>
  );
}
