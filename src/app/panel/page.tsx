import type { Metadata } from "next";
import type { CatalogItem } from "@/domain/schemas";
import { UNIT_LABELS } from "@/domain/units";
import { formatBs } from "@/lib/format";
import { buildWaMeLink, startMessage } from "@/lib/whatsapp-link";
import { requireProvider } from "@/server/auth/session";
import { env } from "@/server/env";

export const metadata: Metadata = { title: "Mi negocio" };

function CatalogTable({ title, items }: { title: string; items: CatalogItem[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      <table className="tabular mt-3 w-full table-fixed border-collapse text-sm">
        <colgroup>
          <col />
          <col className="w-24 sm:w-32" />
          <col className="w-28 sm:w-32" />
        </colgroup>
        <thead>
          <tr className="border-b border-line text-left text-ink-soft">
            <th scope="col" className="py-2 font-medium">
              Nombre
            </th>
            <th scope="col" className="py-2 font-medium">
              Unidad
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              Precio
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-b border-line last:border-0">
              <td className="py-2.5 pr-3">{item.name}</td>
              <td className="py-2.5 pr-3 text-ink-soft">{UNIT_LABELS[item.unit].singular}</td>
              <td className="py-2.5 text-right whitespace-nowrap">{formatBs(item.priceCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export default async function PanelPage() {
  const { provider, scope } = await requireProvider();
  const catalog = (await scope.listCatalog()).filter((i) => i.active);
  const link = buildWaMeLink(env().WHATSAPP_DISPLAY_NUMBER, provider.code);

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Mi negocio</h1>
      <p className="mt-1 text-ink-soft">
        {provider.trade}
        {provider.city ? ` en ${provider.city}` : ""}
      </p>

      <section className="mt-6 rounded-lg border border-line bg-white p-4" aria-labelledby="link-title">
        <h2 id="link-title" className="font-semibold">
          Tu enlace para clientes
        </h2>
        <p className="mt-1 text-sm text-ink-soft">
          Compártelo en tus redes. Abre WhatsApp con el mensaje «{startMessage(provider.code)}».
        </p>
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 block break-all rounded-md bg-brand-tint px-3 py-2 font-mono text-sm text-brand-strong"
        >
          {link}
        </a>
      </section>

      <dl className="tabular mt-6 grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-ink-soft">Tarifa por hora</dt>
          <dd className="font-semibold">{formatBs(provider.hourlyRateCents)}</dd>
        </div>
        <div>
          <dt className="text-ink-soft">Horas estimadas</dt>
          <dd className="font-semibold">{provider.defaultEstimatedHours} h</dd>
        </div>
        <div>
          <dt className="text-ink-soft">Costo de visita</dt>
          <dd className="font-semibold">
            {provider.visitFeeCents > 0 ? formatBs(provider.visitFeeCents) : "Sin costo"}
          </dd>
        </div>
        <div>
          <dt className="text-ink-soft">Validez</dt>
          <dd className="font-semibold">{provider.validityDays} días</dd>
        </div>
      </dl>

      <CatalogTable title="Materiales" items={catalog.filter((i) => i.kind === "material")} />
      <CatalogTable title="Servicios" items={catalog.filter((i) => i.kind === "service")} />

      {catalog.length === 0 && (
        <p className="mt-8 rounded-lg border border-dashed border-line p-6 text-center text-ink-soft">
          Tu catálogo está vacío. Agrega materiales y servicios para que las cotizaciones salgan con
          tus precios.
        </p>
      )}

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Condiciones</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-soft">
          {provider.terms.map((term) => (
            <li key={term}>{term}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
