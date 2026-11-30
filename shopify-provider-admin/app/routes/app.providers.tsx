import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { BlockStack, Card, EmptyState, InlineGrid, InlineStack, Layout, Page, Text } from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { parseBusinessHours, WEEK_DAYS, type WeekDay } from "../models/business-hours";
import { requireOwnerAdmin } from "../models/access.server";
import { listApprovedProviderProfiles } from "../models/provider-applications.server";

const DAY_LABELS: Record<WeekDay, string> = {
  monday: "Lun", tuesday: "Mar", wednesday: "Mié", thursday: "Jue",
  friday: "Vie", saturday: "Sáb", sunday: "Dom",
};

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await requireOwnerAdmin(request);
  return json({ profiles: await listApprovedProviderProfiles(admin) });
};

export default function ProvidersIndex() {
  const { profiles } = useLoaderData<typeof loader>();
  return <Page title="Proveedores registrados" subtitle="Perfiles externos aprobados y datos operativos.">
    <TitleBar title="Proveedores registrados" />
    {profiles.length ? <Layout><Layout.Section><BlockStack gap="400">
      {profiles.map((profile) => <Card key={profile.id}>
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
              <BusinessHoursSummary raw={profile.businessHours} />
            </BlockStack>
          </Card>
        </InlineGrid>
      </Card>)}
    </BlockStack></Layout.Section></Layout> : <EmptyState heading="No hay proveedores aprobados" image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"><p>Los perfiles aparecerán aquí después de aprobar una solicitud de proveedor.</p></EmptyState>}
  </Page>;
}

function Details({ title, lines }: { title: string; lines: string[] }) {
  return <BlockStack gap="100"><Text as="h3" variant="headingSm">{title}</Text>{lines.filter(Boolean).map((line) => <Text as="p" key={line} tone="subdued">{line}</Text>)}</BlockStack>;
}

function BusinessHoursSummary({ raw }: { raw: string }) {
  const hours = parseBusinessHours(raw);
  if (!hours) return <Text as="p" tone="subdued">Horario estructurado aún no configurado.</Text>;
  return <BlockStack gap="100">
    <Text as="p" tone="subdued">{hours.timezone}</Text>
    {WEEK_DAYS.map((day) => {
      const schedule = hours.weekly_hours[day];
      const label = schedule.status === "closed" ? "Cerrado" : schedule.status === "open_24h" ? "24 horas" : schedule.intervals.map((item) => item.start + "–" + item.end + (item.ends_next_day ? " (+1)" : "")).join(" · ");
      return <InlineStack key={day} align="space-between"><Text as="span">{DAY_LABELS[day]}</Text><Text as="span" tone={schedule.status === "closed" ? "subdued" : undefined}>{label}</Text></InlineStack>;
    })}
  </BlockStack>;
}
