'use client';
import { Button } from '@/ui/components/Button';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, FileCode2, FileText, Terminal } from 'lucide-react';
import { installCommand } from '@/grantha.config';
import { CodeBlock } from '@/ui/components/CodeBlock';
import { Copy } from '@/ui/components/Copy';

const steps = [
  {
    title: 'Create your project',
    text: 'Start with a Next.js site, example guides and a working sandbox.',
    path: 'Terminal',
    icon: Terminal,
    code: `${installCommand} my-docs --example
cd my-docs
npm run dev`,
    href: '/guides/quickstart',
    link: 'Run the demo locally',
  },
  {
    title: 'Add an OpenAPI spec',
    text: 'Each operation gets its own reference page, request form and response examples.',
    path: 'content/openapi.yaml',
    icon: FileCode2,
    code: `openapi: 3.1.0
info: { title: Status API, version: "1.0" }
servers: [{ url: /api }]
paths:
  /ping:
    get:
      operationId: ping
      summary: Check service health
      responses:
        "200": { description: Service is online }`,
    href: '/guides/openapi',
    link: 'Connect the example API',
  },
  {
    title: 'Write guides in MDX',
    text: 'Embed a working API call in a tutorial with a single MDX component.',
    path: 'content/docs/status.mdx',
    icon: FileText,
    code: `---
title: Service status
description: Check your connection.
---

## Test the connection

Send a request to see if the API is online.

<Playground id="ping" />`,
    href: '/guides/writing-mdx',
    link: 'Explore MDX components',
  },
];

export const Workflow = ({
  title = 'From spec to site',
  page = false,
}: {
  title?: string;
  page?: boolean;
}) => {
  const Heading = page ? 'h1' : 'h2';
  const [active, setActive] = useState(0);
  const step = steps[active];
  const Icon = step.icon;
  return (
    <section id="how-it-works" className="productWidth workflow">
      <div className="sectionHeading">
        <div>
          <span className="sectionLabel">How it works</span>
          <Heading>{title}</Heading>
        </div>
        <Link href="/guides/quickstart">
          Read the usage guide <ArrowRight size={16} />
        </Link>
      </div>
      <div className="workflowGrid">
        <div className="workflowSteps">
          {steps.map(({ title, text }, index) => (
            <Button
              variant="plain"
              key={title}
              aria-pressed={active === index}
              aria-controls="workflow-example"
              onClick={() => setActive(index)}
            >
              <span className="stepNumber">0{index + 1}</span>
              <span>
                <strong>{title}</strong>
                <span className="stepHint">{text}</span>
              </span>
            </Button>
          ))}
        </div>
        <div className="playground" id="workflow-example">
          <div className="panel">
            <div className="stepTitle">
              <Icon size={16} />
              <span aria-live="polite">{step.path}</span>
              <Copy label={'Copy ' + step.path} value={step.code} />
            </div>
            <CodeBlock value={step.code} wrap />
            {active === 0 && (
              <div className="stepFiles">
                <span>my-docs/</span>
                <span>├── content/home/index.mdx</span>
                <span>├── content/docs/</span>
                <span>├── examples/grantha.yaml</span>
                <span>└── grantha.config.ts</span>
              </div>
            )}
            <Link href={step.href}>
              {step.link} <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
