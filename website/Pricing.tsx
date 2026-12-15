import Link from 'next/link';
import { ArrowRight, Check, MessageSquare } from 'lucide-react';
import { InterestDialog } from '@/containers/Modals/Interest';
import { productPages } from '@/grantha.config';
import { plans, services } from '@/utils/validations/interestSchema';
import { cloudPlans, serviceOffers } from '@/website/offers';
import { PlanArt } from '@/website/PlanArt';
import { Questions } from '@/website/Questions';

const included = [
  'Unlimited projects and endpoints',
  'OpenAPI reference and MDX guides',
  'Unlimited API versions and languages',
  'Live playground with auth and timing',
  'Editable navigation and components',
  'Your own branding and domain',
];

const Features = ({ items }: { items: string[] }) => (
  <ul>
    {items.map((item) => (
      <li key={item}>
        <Check size={16} aria-hidden="true" /> {item}
      </li>
    ))}
  </ul>
);

export const Plans = ({
  title,
  highlight,
  description,
  subtext,
}: {
  title: string;
  highlight: string;
  description: string;
  subtext: string;
}) => (
  <section className="pricingIntro" aria-labelledby="pricing-heading">
    <div className="productWidth">
      <div className="planHeading">
        <div className="sectionLabel">Pricing</div>
        <h1 id="pricing-heading">
          {title}{' '}
          <span>
            {highlight}
            <svg viewBox="0 0 232 14" aria-hidden="true">
              <path d="M2 11Q92 -7 227 6Q235 7 230 11Q117 2 4 14Q0 15 2 11Z" />
            </svg>
          </span>
        </h1>
        <p>
          {description}
          <br /> {subtext}
        </p>
      </div>
      <div className="planGrid">
        <article className="planCard" aria-labelledby="plan-free">
          <div className="planTop">
            <PlanArt plan="free" />
            <span>MIT license</span>
          </div>
          <h2 id="plan-free">Open source</h2>
          <p>For anyone who wants full control.</p>
          <div className="price">
            <strong>$0</strong> forever
          </div>
          <Link className="planButton" href="/guides/quickstart">
            Get started free <ArrowRight size={17} />
          </Link>
          <Features items={included} />
        </article>
        {plans.map((key) => {
          const plan = cloudPlans[key];
          return (
            <article
              id={key}
              className="planCard"
              data-plan={key}
              aria-labelledby={'plan-' + key}
              key={key}
            >
              <div className="planTop">
                <PlanArt plan={key} />
                <span>{key === 'cloud' ? 'Early access waitlist' : 'Planned'}</span>
              </div>
              <h2 id={'plan-' + key}>{plan.name}</h2>
              <p>{plan.summary}</p>
              <div className="price">
                <strong>${plan.monthly}</strong> / month
              </div>
              <InterestDialog
                className="planButton"
                purpose={{ kind: 'waitlist', topic: key }}
                label={'Join ' + plan.name + ' waitlist'}
              />
              <Features items={plan.features} />
            </article>
          );
        })}
      </div>
      <p className="planFootnote">
        Cloud and Pro are planned. Features and prices in USD are proposed. Joining is free.
      </p>
    </div>
  </section>
);

export const Services = ({ title, description }: { title: string; description: string }) => (
  <section id="services" className="services" aria-labelledby="services-title">
    <div className="productWidth planSplit">
      <div>
        <span className="sectionLabel">Services</span>
        <h2 id="services-title">{title}</h2>
        <p>{description}</p>
      </div>
      <div className="serviceRows">
        {services.map((key) => {
          const offer = serviceOffers[key];
          return (
            <article key={key} aria-labelledby={'service-' + key}>
              <div>
                <h3 id={'service-' + key}>{offer.name}</h3>
                <p>{offer.description}</p>
              </div>
              <div>
                <span>{offer.price}</span>
                <InterestDialog
                  purpose={{ kind: 'service', topic: key }}
                  label={key === 'enterprise' ? 'Contact us' : 'Get a quote'}
                  className="textAction"
                />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  </section>
);

export const PricingFAQ = ({ title }: { title: string }) => (
  <section className="planFaq productWidth planSplit" aria-labelledby="questions-title">
    <div>
      <span className="sectionLabel">FAQ</span>
      <h2 id="questions-title">{title}</h2>
      <Link className="textAction" href={productPages.feedback}>
        <MessageSquare size={16} /> Give feedback
      </Link>
    </div>
    <Questions />
  </section>
);
