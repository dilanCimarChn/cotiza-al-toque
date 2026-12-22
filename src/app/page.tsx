import Link from "next/link";

const SAMPLE_LINES = [
  { label: "Melamina 18 mm", qty: "3 pza", amount: "1.350,00" },
  { label: "Bisagra cierre suave", qty: "4 pza", amount: "72,00" },
  { label: "Armado e instalación", qty: "16 h", amount: "800,00" },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 py-8 sm:py-14">
      <header className="flex items-center justify-between">
        <span className="text-lg font-bold tracking-tight text-brand">Cotiza al Toque</span>
        <Link
          href="/ingresar"
          className="rounded-md px-3 py-2 text-sm font-semibold text-brand hover:bg-brand-tint"
        >
          Entrar al panel
        </Link>
      </header>

      <section className="mt-10 grid items-center gap-10 sm:mt-16 sm:grid-cols-2">
        <div>
          <h1 className="text-4xl leading-[1.1] font-bold tracking-tight sm:text-5xl">
            Del WhatsApp a la cotización, sin hacer cuentas a mano.
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-soft">
            Tu cliente manda un texto, un audio o una foto. Recibes una cotización con tus precios,
            la revisas y se la envías con un toque. Él la acepta y paga el anticipo.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/ingresar"
              className="rounded-md bg-brand px-5 py-3 font-semibold text-white hover:bg-brand-strong"
            >
              Configurar mi negocio
            </Link>
          </div>
        </div>

        {/* The product in one picture: a chat message turned into a priced quote. */}
        <figure aria-label="Ejemplo: un mensaje convertido en cotización" className="relative">
          <div className="ml-auto w-[85%] rounded-2xl rounded-br-sm bg-[#dcf3e4] px-4 py-3 text-[15px] shadow-sm">
            Hola, quiero un ropero de melamina de 1,80 × 2,10 con 2 puertas. Te mando foto 📷
            <span className="mt-1 block text-right text-xs text-ink-soft">10:42</span>
          </div>
          <div className="-mt-1 ml-3 h-6 w-px bg-line" aria-hidden />
          <div className="rounded-lg border border-line bg-white p-5 shadow-[0_1px_0_#d6deda]">
            <div className="flex items-baseline justify-between border-b border-line pb-3">
              <span className="font-semibold">Cotización CARP01-0007</span>
              <span className="text-sm text-ink-soft">válida 15 días</span>
            </div>
            <table className="tabular mt-3 w-full text-sm">
              <tbody>
                {SAMPLE_LINES.map((line) => (
                  <tr key={line.label}>
                    <td className="py-1.5">{line.label}</td>
                    <td className="py-1.5 text-right text-ink-soft">{line.qty}</td>
                    <td className="py-1.5 text-right">{line.amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="tabular mt-3 space-y-1 border-t border-line pt-3 text-sm">
              <div className="flex justify-between font-semibold">
                <dt>Total</dt>
                <dd>Bs 2.222,00</dd>
              </div>
              <div className="flex justify-between text-brand">
                <dt>Anticipo 50 %</dt>
                <dd>Bs 1.111,00</dd>
              </div>
            </dl>
          </div>
        </figure>
      </section>

      <section className="mt-16 grid gap-6 border-t border-line pt-8 text-sm sm:grid-cols-3">
        <p>
          <strong className="block text-base">Tus precios, no los de la IA.</strong>
          <span className="text-ink-soft">
            La IA entiende el pedido; los montos salen de tu catálogo y se calculan exactos.
          </span>
        </p>
        <p>
          <strong className="block text-base">Nada sale sin tu visto bueno.</strong>
          <span className="text-ink-soft">
            Apruebas o pides cambios por WhatsApp o desde el panel antes de que el cliente la vea.
          </span>
        </p>
        <p>
          <strong className="block text-base">Para cualquier oficio.</strong>
          <span className="text-ink-soft">
            Carpintería, plomería, gigantografías o software: solo cambian tus datos.
          </span>
        </p>
      </section>
    </main>
  );
}
