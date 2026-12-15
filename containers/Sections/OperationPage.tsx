import { notFound } from 'next/navigation';
import { site } from '@/grantha.config';
import { loadCatalog } from '@/lib/source';
import { docsFor } from '@/lib/docs';
import type { Edition } from '@/Types/documentation.types';
import { translator } from '@/lib/language-files';
import { settings } from '@/lib/settings';
import { operationIndex } from '@/lib/reference';
import { OperationRequest } from '@/api/hooks/useOperationRequest';
import { Playground } from '@/containers/Sections/Playground';
import { Reference, Pager } from '@/containers/Sections/Reference';
import { Guide } from '@/containers/Sections/Guide';

export const OperationPage = async ({
  slug,
  edition = settings.base,
}: {
  slug?: string;
  edition?: Edition;
}) => {
  const { notesFor } = docsFor(edition);
  const catalog = await loadCatalog(edition);
  const t = await translator(edition);
  const { operations } = catalog;
  const index = slug ? operationIndex(operations, slug) : 0;
  const op = operations[index];
  if (!op) notFound();
  const guide = notesFor(op.slug);
  return (
    <OperationRequest key={op.url} op={op}>
      <div className="reference">
        <article className="manual">
          <Reference
            prefix={edition.prefix}
            referenceUrls={new Map(operations.map((item) => [item.id, item.url]))}
            op={op}
            t={t}
            home={edition.prefix + site.reference}
          >
            {guide && (
              <Guide
                prefix={edition.prefix}
                language={guide.grantha.language}
                content={guide.default}
                catalog={catalog}
                operationId={op.id}
              />
            )}
          </Reference>
        </article>
        <div id="playground">
          <Playground />
        </div>
        <Pager t={t} previous={operations[index - 1]} next={operations[index + 1]} />
      </div>
    </OperationRequest>
  );
};
