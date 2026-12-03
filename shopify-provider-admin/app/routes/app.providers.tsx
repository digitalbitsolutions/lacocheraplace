import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData, useSearchParams } from "@remix-run/react";
import { useMemo } from "react";
import { BlockStack, Card, EmptyState, InlineGrid, InlineStack, Layout, Page, Pagination, Text, TextField } from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { resolveBusinessHours, WEEK_DAYS, type WeekDay } from "../models/business-hours";
import { requireOwnerAdmin } from "../models/access.server";
import { listApprovedProviderProfiles } from "../models/provider-applications.server";

const DAY_LABELS: Record<WeekDay, string> = {
  monday: "Lun", tuesday: "Mar", wednesday: "Mié", thursday: "Jue",
  friday: "Vie", saturday: "Sáb", sunday: "Dom",
};
const PAGE_SIZE = 10;

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await requireOwnerAdmin(request);
  return json({ profiles: await listApprovedProviderProfiles(admin) });
};

export default function ProvidersIndex() {
  const { profiles } = useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const filtered = useMemo(() => {
    const terms = normalize(query);
    if (!terms) return profiles;
    return profiles.filter((profile) => normalize([
      profile.displayName, profile.catalogVendorName, profile.contactName, profile.email,
      profile.phone, profile.whatsapp, profile.addressLine1, profile.city,
      profile.provinceOrRegion, profile.country, ...profile.serviceCategories,
    ].join(" ")).includes(terms));
  }, [profiles, query]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const displayed = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const updateSearch = (nextQuery: string, nextPage = 1) => {
    const next = new URLSearchParams();
    if (nextQuery.trim()) next.set("q", nextQuery);
    if (nextPage > 1) next.set("page", String(nextPage));
    setSearchParams(next);
  };
  return <Page title="Proveedores registrados" subtitle="Perfiles externos aprobados y datos operativos.">
    <TitleBar title="Proveedores registrados" />
    {profiles.length ? <Layout><Layout.Section><BlockStack gap="400">
      <Card>
        <BlockStack gap="300">
          <TextField label="Buscar proveedores" labelHidden value={query} onChange={(value) => updateSearch(value)} autoComplete="off" placeholder="Nombre, correo, teléfono, ciudad o categoría" clearButton={Boolean(query)} onClearButtonClick={() => updateSearch("")} />
          <InlineStack align="space-between">
            <Text as="p" tone="subdued">{filtered.length === 1 ? "1 proveedor encontrado" : String(filtered.length) + " proveedores encontrados"}</Text>
            {totalPages > 1 ? <Text as="p" tone="subdued">Página {currentPage} de {totalPages}</Text> : null}
          </InlineStack>
        </BlockStack>
      </Card>
      {displayed.length ? displayed.map((profile) => <Card key={profile.id}>
        <InlineGrid columns={{ xs: 1, md: "twoThirds oneThird" }} gap="500">
          <BlockStack gap="300">
            <BlockStack gap="100">
              <Text as="h2" variant="headingMd">{profile.displayName}</Text>
              <Text as="p" tone="subdued">{profile.catalogVendorName || "Sin nombre de catálogo"}</Text>
            </BlockStack>
            <InlineGrid columns={{ xs: 1, sm: 2 }} gap="300">
              <Details title="Contacto" lines={[profile.contactName, profile.email, profile.phone, profile.whatsapp ? "WhatsApp: " + profile.whatsapp : ""]} />
              <Details title="Ubicación" lines={[profile.addressLine1, [profile.city, profile.provinceOrRegion, profile.postalCode].filter(Boolean).join(", "), profile.country]} />
            </InlineGrid>
            {profile.serviceCategories.length ? <Text as="p" tone="subdued">Categorías: {profile.serviceCategories.join(", ")}</Text> : null}
            {profile.description ? <Text as="p">{profile.description}</Text> : null}
            {profile.websiteUrl ? <Text as="p"><a href={profile.websiteUrl} target="_blank" rel="noreferrer">Visitar web</a></Text> : null}
          </BlockStack>
          <Card background="bg-surface-secondary">
            <BlockStack gap="200">
              <Text as="h3" variant="headingSm">Horario de atención</Text>
              <BusinessHoursSummary raw={profile.businessHours} legacyRaw={profile.openingHours} />
            </BlockStack>
          </Card>
        </InlineGrid>
      </Card>) : <Card><EmptyState heading="No se encontraron proveedores" image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"><p>Prueba con el nombre, correo, teléfono, ciudad o categoría del proveedor.</p></EmptyState></Card>}
      {totalPages > 1 ? <InlineStack align="center"><Pagination hasPrevious={currentPage > 1} onPrevious={() => updateSearch(query, currentPage - 1)} hasNext={currentPage < totalPages} onNext={() => updateSearch(query, currentPage + 1)} label={"Página " + currentPage + " de " + totalPages} /></InlineStack> : null}
    </BlockStack></Layout.Section></Layout> : <EmptyState heading="No hay proveedores aprobados" image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"><p>Los perfiles aparecerán aquí después de aprobar una solicitud de proveedor.</p></EmptyState>}
  </Page>;
}

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").trim();
}

function Details({ title, lines }: { title: string; lines: string[] }) {
  return <BlockStack gap="100"><Text as="h3" variant="headingSm">{title}</Text>{lines.filter(Boolean).map((line) => <Text as="p" key={line} tone="subdued">{line}</Text>)}</BlockStack>;
}

function BusinessHoursSummary({ raw, legacyRaw }: { raw: string; legacyRaw: string }) {
  const hours = resolveBusinessHours(raw, legacyRaw);
  if (!hours) return <BlockStack gap="100">
    <Text as="p" tone="subdued">Horario estructurado aún no configurado.</Text>
    <Text as="p" tone="subdued">Sonda de horario: `business_hours` {raw.trim() ? "no tiene un JSON válido" : "está vacío"} ({raw.trim().length} caracteres); `opening_hours` {legacyRaw.trim() ? "es texto no convertible" : "está vacío"} ({legacyRaw.trim().length} caracteres).</Text>
  </BlockStack>;
  return <BlockStack gap="100">
    {!raw.trim() && legacyRaw.trim() ? <Text as="p" tone="subdued">Horario heredado: se migrará al guardar el perfil.</Text> : null}
    <Text as="p" tone="subdued">{hours.timezone}</Text>
    {WEEK_DAYS.map((day) => {
      const schedule = hours.weekly_hours[day];
      const label = schedule.status === "closed" ? "Cerrado" : schedule.status === "open_24h" ? "24 horas" : schedule.intervals.map((item) => item.start + "–" + item.end + (item.ends_next_day ? " (+1)" : "")).join(" · ");
      return <InlineStack key={day} align="space-between"><Text as="span">{DAY_LABELS[day]}</Text><Text as="span" tone={schedule.status === "closed" ? "subdued" : undefined}>{label}</Text></InlineStack>;
    })}
  </BlockStack>;
}
