import Link from "next/link";
import { Container } from "@/components/layout/container";
import { JsonLd } from "./json-ld";
import { breadcrumbSchema } from "@/lib/seo";

export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  return (
    <div className="bg-ivory-50 pt-6">
    <Container>
      <JsonLd data={breadcrumbSchema(items)} />
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500">
          {items.map((item, i) => {
            const last = i === items.length - 1;
            return (
              <li key={item.path} className="flex items-center gap-1.5">
                {i > 0 && <span aria-hidden="true" className="text-ivory-300">/</span>}
                {last ? (
                  <span aria-current="page" className="text-navy-900">{item.name}</span>
                ) : (
                  <Link href={item.path} className="hover:text-navy-950 hover:underline underline-offset-4">
                    {item.name}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </Container>
    </div>
  );
}
