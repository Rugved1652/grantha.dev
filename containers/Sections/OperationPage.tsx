import { notFound } from 'next/navigation';
import { site } from '@/grantha.config';
import { loadSpec } from '@/lib/source';
import { operationLocation } from '@/lib/openapi/previews';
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
  embedded = false,
  edition = settings.base,
}: {
  slug?: string;
  embedded?: boolean;
  edition?: Edition;
}) => {
  const { notesFor } = docsFor(edition);
  const { catalog, document } = await loadSpec(edition);
  const t = await translator(edition);
  const { operations } = catalog;
  const index = slug ? operationIndex(operations, slug) : 0;
  const op = operations[index];
  if (!op) notFound();
  const guide = notesFor(op.slug);
  const location = operationLocation(document, ['paths', op.path], op.method);
  return (
    <OperationRequest key={op.url} op={op}>
      <div className="reference">
        <article className="manual">
          <Reference
            prefix={edition.prefix}
            sourcePointer={location.source ?? location.id}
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
        {!embedded && <Pager t={t} previous={operations[index - 1]} next={operations[index + 1]} />}
      </div>
    </OperationRequest>
  );
};
