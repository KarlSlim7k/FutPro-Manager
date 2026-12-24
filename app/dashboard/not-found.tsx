import { PageHeader } from "@/components/ui/page-header";
import { TextLink } from "@/components/ui/text-link";

export default function DashboardNotFound() {
  return (
    <section>
      <PageHeader
        title="No encontramos esta página"
        description="Puede que el enlace esté mal escrito, que lo que buscas ya no exista o que no tengas acceso."
        action={
          <TextLink href="/dashboard" className="min-h-11">
            Ir al panel
          </TextLink>
        }
      />
    </section>
  );
}
