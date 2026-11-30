import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json, redirect } from "@remix-run/node";
import { Form, useActionData, useLoaderData } from "@remix-run/react";
import {
  Badge,
  Banner,
  BlockStack,
  Button,
  Card,
  DescriptionList,
  Layout,
  Page,
  Text,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { requireOwnerAdmin } from "../models/access.server";
import {
  approveProviderApplicationRequest,
  declineProviderApplicationRequest,
  ensureProviderCustomer,
  ensureProviderProfileDefinition,
  getProviderApplicationRequestByHandle,
  linkProviderCustomer,
} from "../models/provider-applications.server";
import {
  createProviderPortalInvite,
  sendProviderCustomerLoginEmail,
  sendProviderPortalInviteEmail,
} from "../models/provider-portal.server";
import { usesNativeProviderAccounts } from "../models/provider-customer-auth.server";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { admin } = await requireOwnerAdmin(request);
  const requestHandle = params.requestId;

  if (!requestHandle) {
    throw new Response("Solicitud no encontrada.", { status: 404 });
  }

  const application = await getProviderApplicationRequestByHandle(
    admin,
    requestHandle,
  );
  if (!application) {
    throw new Response("Solicitud no encontrada.", { status: 404 });
  }

  return json({ application });
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const { admin, session } = await requireOwnerAdmin(request);
  const requestHandle = params.requestId;

  if (!requestHandle) {
    throw new Response("Solicitud no encontrada.", { status: 404 });
  }

  const application = await getProviderApplicationRequestByHandle(
    admin,
    requestHandle,
  );
  if (!application) {
    throw new Response("Solicitud no encontrada.", { status: 404 });
  }

  const formData = await request.formData();
  const intent = String(formData.get("intent") || "");
  const reviewerEmail = session.email || "";

  try {
    if (intent === "approve") {
      // This gate is only enabled after Shopify Customer Accounts is enabled
      // for the store and the custom app is re-authorized for customer scopes.
      const customerId = process.env.PROVIDER_CUSTOMER_ACCOUNTS_ENABLED === "true"
        ? await ensureProviderCustomer(admin, application)
        : "";
      await ensureProviderProfileDefinition(admin);
      if (usesNativeProviderAccounts()) {
        await sendProviderCustomerLoginEmail({ email: application.email });
      } else {
        const invite = await createProviderPortalInvite(application);
        await sendProviderPortalInviteEmail({
          email: application.email,
          url: invite.url,
          expiresAt: invite.expiresAt,
        });
      }
      await approveProviderApplicationRequest(
        admin,
        application,
        reviewerEmail,
      );
      if (customerId) await linkProviderCustomer(application, customerId);
      return redirect(`/app/requests/${encodeURIComponent(application.handle)}?result=approved`);
    }

    if (intent === "decline") {
      const declineReason = String(formData.get("declineReason") || "");
      await declineProviderApplicationRequest(
        admin,
        application.id,
        declineReason,
        reviewerEmail,
      );
      return redirect(`/app/requests/${encodeURIComponent(application.handle)}?result=declined`);
    }

    return json({ error: "Accion no soportada." }, { status: 400 });
  } catch (error) {
    return json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudo procesar la solicitud.",
      },
      { status: 400 },
    );
  }
};

export default function ProviderApplicationDetail() {
  const { application } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();

  return (
    <Page
      title={application.displayName}
      subtitle={`Solicitud ${application.status}`}
      backAction={{ content: "Solicitudes", url: "/app" }}
    >
      <TitleBar title={application.displayName} />
      <BlockStack gap="500">
        {actionData?.error ? (
          <Banner tone="critical">{actionData.error}</Banner>
        ) : null}

        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="500">
                <BlockStack gap="100">
                  <Text as="h2" variant="headingLg">
                    {application.displayName}
                  </Text>
                  <Badge tone={getStatusTone(application.status)}>
                    {application.status}
                  </Badge>
                  <Text as="p" tone="subdued">
                    Submission ID: {application.submissionId}
                  </Text>
                </BlockStack>

                <SectionCard
                  title="Solicitud de acceso"
                  items={[
                    ["Email", application.email],
                  ]}
                />
              </BlockStack>
            </Card>
          </Layout.Section>

          <Layout.Section variant="oneThird">
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">
                  Gestion
                </Text>
                <Text as="p" tone="subdued">
                  Enviada: {formatDateTime(application.submittedAt)}
                </Text>
                <Text as="p" tone="subdued">
                  Revisada: {formatDateTime(application.reviewedAt)}
                </Text>
                <Text as="p" tone="subdued">
                  Revisor: {application.reviewedByEmail || "-"}
                </Text>

                {application.status === "pending" ? (
                  <BlockStack gap="300">
                    <Form method="post">
                      <input type="hidden" name="intent" value="approve" />
                      <Button submit variant="primary" fullWidth>
                        Aprobar solicitud
                      </Button>
                    </Form>

                    <Form method="post">
                      <input type="hidden" name="intent" value="decline" />
                      <BlockStack gap="200">
                        <label
                          htmlFor="decline-reason"
                          style={{
                            display: "block",
                            fontSize: "0.875rem",
                            fontWeight: 600,
                            color: "var(--p-color-text)",
                          }}
                        >
                          Motivo del rechazo
                        </label>
                        <textarea
                          id="decline-reason"
                          name="declineReason"
                          rows={4}
                          required
                          defaultValue=""
                          style={{
                            width: "100%",
                            padding: "0.75rem",
                            borderRadius: "0.75rem",
                            border: "1px solid var(--p-color-border)",
                            background: "var(--p-color-bg-surface)",
                            color: "var(--p-color-text)",
                            font: "inherit",
                            resize: "vertical",
                          }}
                        />
                        <Text as="p" tone="subdued">
                          Este campo es obligatorio para declinar.
                        </Text>
                        <Button submit tone="critical" fullWidth>
                          Declinar solicitud
                        </Button>
                      </BlockStack>
                    </Form>
                  </BlockStack>
                ) : (
                  <Banner tone={application.status === "approved" ? "success" : "critical"}>
                    {application.status === "approved"
                      ? "Solicitud aprobada. Invitación al panel de proveedor enviada."
                      : `Solicitud declinada. Motivo: ${application.declineReason || "-"}`}
                  </Banner>
                )}
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}

function SectionCard({
  title,
  items,
}: {
  title: string;
  items: Array<[string, string]>;
}) {
  return (
    <Card>
      <BlockStack gap="300">
        <Text as="h3" variant="headingMd">
          {title}
        </Text>
        <DescriptionList
          items={items.map(([term, description]) => ({
            term,
            description: description || "-",
          }))}
        />
      </BlockStack>
    </Card>
  );
}

function formatDateTime(value: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getStatusTone(status: string) {
  if (status === "approved") return "success";
  if (status === "declined") return "critical";
  return "attention";
}
