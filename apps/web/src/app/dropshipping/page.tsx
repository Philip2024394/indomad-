import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Truck,
  Search,
  PackageCheck,
  Send,
  UserCheck,
  Armchair,
  Sparkles,
  Leaf,
  ShoppingBag,
  Info,
  AlertTriangle,
  ArrowRight,
  Store,
} from 'lucide-react';
import { LandingHeader } from '@/components/landing/header';
import { LandingBackdrop } from '@/components/landing/landing-backdrop';
import { FooterNav } from '@/components/landing/footer-nav';
import { getLocale } from '@/i18n/get-locale';
import { buildPageMetadata } from '@/lib/seo';

/**
 * `/dropshipping` — sales page for the optional direct-to-customer
 * fulfilment service. Owner implementation directive 2026-12-13 F.
 *
 * Positioning: this page sells the opportunity to retailers and
 * social-commerce sellers. It is NOT a help article. The call-to-action
 * leads into the existing product search journey.
 *
 * Honesty boundaries (explicit in the directive, enforced here):
 *   - No invented tracking, no fake supplier-approved stock.
 *   - The US$3.99 figure is called out as a PROPOSED commercial price,
 *     not a confirmed permanent tariff.
 *   - The sister fulfilment company is described as a separate operator,
 *     not an "IndoniseaMade department".
 *   - No integrated dispatch API is claimed. First release operates on a
 *     controlled manual fulfilment workflow; the page reflects that.
 *   - No "guaranteed shipping cost" or invented delivery date.
 */

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildPageMetadata({
    path: '/dropshipping',
    title:
      'Dropshipping — sell Indonesian products without holding stock · IndonesianMade',
    description:
      'Optional direct-to-customer fulfilment for eligible Indonesian products. Retailers and social-commerce sellers can sell distinctive goods without storing inventory. A separate fulfilment partner dispatches from Indonesia on approval.',
    locale,
  });
}

/* ─────────── palette (matches landing / tropical pages) ─────────── */
const BRASS = '#F4C842';
const BRASS_DEEP = '#D4A017';
const BRASS_HAIRLINE = 'rgba(244,200,66,0.55)';
const CHARCOAL = '#141821';
const CREAM = '#FDFAF2';
const CREAM_MUTED = 'rgba(253,250,242,0.82)';
const CHARCOAL_CARD = 'rgba(12,16,24,0.78)';

export default function DropshippingPage() {
  return (
    <main
      className="relative isolate flex min-h-dvh flex-col bg-white"
      style={{ fontFamily: 'Arial, Helvetica, system-ui, sans-serif', color: CHARCOAL }}
    >
      <LandingBackdrop />
      <LandingHeader />

      {/* ────── Hero ────── */}
      <section
        style={{
          position: 'relative',
          zIndex: 1,
          padding: '56px 20px 36px',
          maxWidth: 1160,
          margin: '0 auto',
          width: '100%',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 12px',
            borderRadius: 999,
            border: `1px solid ${BRASS_HAIRLINE}`,
            background: 'rgba(244,200,66,0.14)',
            color: BRASS,
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: '0.3em',
            textTransform: 'uppercase',
            marginBottom: 18,
          }}
        >
          <Truck size={13} strokeWidth={2.4} />
          Direct-to-customer fulfilment
        </div>

        <h1
          style={{
            margin: 0,
            fontSize: 'clamp(28px, 4vw, 44px)',
            lineHeight: 1.1,
            fontWeight: 800,
            color: CREAM,
            textShadow: '0 2px 10px rgba(0,0,0,0.45)',
            maxWidth: 820,
          }}
        >
          Sell Indonesian products without holding stock.
        </h1>
        <p
          style={{
            margin: '14px 0 0',
            fontSize: 'clamp(15px, 1.4vw, 18px)',
            lineHeight: 1.55,
            color: CREAM_MUTED,
            maxWidth: 720,
          }}
        >
          Connect with Indonesian suppliers through IndoniseaMade and have{' '}
          <strong style={{ color: CREAM }}>eligible products</strong> dispatched
          directly to your customer&rsquo;s address. Useful for higher-value
          items where you want to test demand before committing to inventory.
        </p>

        <div
          style={{
            marginTop: 24,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <CtaButton href="/find-products" primary>
            Explore eligible products <ArrowRight size={16} strokeWidth={2.4} />
          </CtaButton>
          <CtaButton href="/request-quotation">
            Ask about dropshipping <ArrowRight size={16} strokeWidth={2.4} />
          </CtaButton>
        </div>

        {/* Honest preview banner — service state */}
        <div
          role="note"
          style={{
            marginTop: 26,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            padding: '12px 14px',
            borderRadius: 10,
            border: `1px solid ${BRASS_HAIRLINE}`,
            background: 'rgba(5,8,17,0.55)',
            color: CREAM_MUTED,
            fontSize: 12.5,
            lineHeight: 1.5,
            maxWidth: 760,
          }}
        >
          <Info
            size={16}
            strokeWidth={2.2}
            color={BRASS}
            style={{ flexShrink: 0, marginTop: 2 }}
          />
          <span>
            <strong style={{ color: CREAM }}>Early-release service.</strong>{' '}
            Fulfilment is coordinated manually with a separate Indonesian
            dispatch partner while the direct integration is being built.
            Product eligibility, courier charges and delivery times are
            confirmed per order — no automated dispatch is promised yet.
          </span>
        </div>
      </section>

      {/* ────── A · How it works ────── */}
      <Section title="How it works" caption="Five simple stages">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 14,
          }}
        >
          <Step n={1} Icon={Search} title="Find a product">
            Browse Indonesian suppliers on IndoniseaMade.
          </Step>
          <Step n={2} Icon={Truck} title="Choose direct delivery">
            Select dropshipping on an eligible product at checkout.
          </Step>
          <Step n={3} Icon={Send} title="Enter your customer&rsquo;s details">
            Provide the final recipient&rsquo;s delivery address.
          </Step>
          <Step n={4} Icon={PackageCheck} title="We coordinate fulfilment">
            A separate fulfilment partner handles the agreed dispatch.
          </Step>
          <Step n={5} Icon={UserCheck} title="Your customer receives it">
            Tracking information is shared when the courier supplies it.
          </Step>
        </div>
      </Section>

      {/* ────── B · Why higher-value products ────── */}
      <Section
        title="Particularly useful for higher-value products"
        caption="Where inventory risk is highest"
      >
        <ul
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 12,
            margin: 0,
            padding: 0,
            listStyle: 'none',
          }}
        >
          <BulletCard>Avoid buying large quantities of stock upfront.</BulletCard>
          <BulletCard>Test demand before committing to inventory.</BulletCard>
          <BulletCard>
            Offer distinctive Indonesian products to your existing customers.
          </BulletCard>
          <BulletCard>Skip storing bulky items in your own premises.</BulletCard>
          <BulletCard>Reduce the work of arranging individual dispatches yourself.</BulletCard>
          <BulletCard>
            Explore new categories with less inventory commitment.
          </BulletCard>
        </ul>

        <p
          style={{
            margin: '18px 0 0',
            fontSize: 13,
            color: CREAM_MUTED,
            lineHeight: 1.55,
          }}
        >
          Dropshipping does <strong style={{ color: CREAM }}>not</strong>{' '}
          remove your obligation to pay for the product, the service fee,
          shipping or any taxes and duties. It changes <em>where</em> the
          product is sent, not <em>whether</em> you pay for it.
        </p>
      </Section>

      {/* ────── C · Illustrative example ────── */}
      <Section title="An illustrative example" caption="How a retailer typically uses this">
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            padding: '18px 20px',
            borderRadius: 14,
            border: `1px solid ${BRASS_HAIRLINE}`,
            background: CHARCOAL_CARD,
          }}
        >
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: CREAM }}>
            A UK home-furnishings retailer discovers a premium Indonesian
            rattan armchair on IndoniseaMade.
          </p>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: CREAM }}>
            She lists it on her own Shopify store. A customer in Manchester
            places an order.
          </p>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: CREAM }}>
            She purchases the chair through IndoniseaMade, selects{' '}
            <strong>direct-to-customer fulfilment</strong>, and enters the
            Manchester delivery address.
          </p>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: CREAM }}>
            The fulfilment partner dispatches the chair from Indonesia.
            The retailer never has to receive, store or re-ship the item.
          </p>
          <p
            style={{
              margin: '4px 0 0',
              fontSize: 12.5,
              color: CREAM_MUTED,
              lineHeight: 1.55,
              fontStyle: 'italic',
            }}
          >
            Illustrative example only. Supplier approval, product availability,
            courier charges, delivery times and handling requirements are
            confirmed per order.
          </p>
        </div>
      </Section>

      {/* ────── D · Suitable product categories ────── */}
      <Section title="What products are suitable?" caption="Administrator and supplier approve eligibility">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: 12,
          }}
        >
          <CategoryTile Icon={Armchair} label="Furniture" />
          <CategoryTile Icon={Sparkles} label="Premium handicrafts" />
          <CategoryTile Icon={Leaf} label="Rattan &amp; wooden goods" />
          <CategoryTile Icon={ShoppingBag} label="Leather goods" />
          <CategoryTile Icon={Store} label="Selected fashion" />
          <CategoryTile Icon={PackageCheck} label="Specialist manufactured goods" />
        </div>
        <p
          style={{
            margin: '18px 0 0',
            fontSize: 13,
            color: CREAM_MUTED,
            lineHeight: 1.55,
          }}
        >
          Not every product is eligible. Items with fragile packaging,
          special handling, export restrictions or unusually high shipping
          costs are reviewed before dropshipping is turned on.
        </p>
      </Section>

      {/* ────── E · Costs and delivery ────── */}
      <Section title="Costs and delivery" caption="What you pay, broken out clearly">
        <ul
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            margin: 0,
            padding: 0,
            listStyle: 'none',
          }}
        >
          <LineItem
            label="Product purchase price"
            body="The supplier&rsquo;s price for the item itself."
          />
          <LineItem
            label="Dropshipping service fee"
            body={
              <>
                Separately displayed at checkout.{' '}
                <strong style={{ color: CREAM }}>
                  Proposed starting price: US$3.99 per shipment.
                </strong>{' '}
                This figure is a proposed commercial price, not a confirmed
                permanent tariff — the authorised administrator may adjust it
                before launch.
              </>
            }
          />
          <LineItem
            label="Courier / shipping charge"
            body="Calculated separately based on weight, destination and service level. Not bundled into the service fee."
          />
          <LineItem
            label="Customs duties and taxes"
            body="May apply depending on destination country. Customers are responsible for any import charges unless agreed otherwise."
          />
        </ul>

        <div
          role="note"
          style={{
            marginTop: 18,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            padding: '12px 14px',
            borderRadius: 10,
            border: `1px solid ${BRASS_HAIRLINE}`,
            background: 'rgba(244,200,66,0.10)',
            color: CREAM_MUTED,
            fontSize: 12.5,
            lineHeight: 1.5,
          }}
        >
          <AlertTriangle
            size={16}
            strokeWidth={2.2}
            color={BRASS}
            style={{ flexShrink: 0, marginTop: 2 }}
          />
          <span>
            Delivery estimates depend on the product, destination and
            shipping arrangement. IndoniseaMade does not publish invented
            shipping times — dates are confirmed per order once the
            supplier and fulfilment partner have accepted the dispatch.
          </span>
        </div>
      </Section>

      {/* ────── F · CTAs ────── */}
      <section
        style={{
          position: 'relative',
          zIndex: 1,
          padding: '28px 20px 64px',
          maxWidth: 1160,
          margin: '0 auto',
          width: '100%',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            padding: '22px 22px',
            borderRadius: 16,
            border: `1px solid ${BRASS_HAIRLINE}`,
            background:
              'linear-gradient(180deg, rgba(244,200,66,0.12) 0%, rgba(5,8,17,0.65) 100%)',
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: 'clamp(20px, 2.4vw, 26px)',
              fontWeight: 800,
              color: CREAM,
            }}
          >
            Ready to sell Indonesian products without holding stock?
          </h2>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: CREAM_MUTED }}>
            Start with the existing IndoniseaMade product directory. Eligible
            products will show a dropshipping option once per-product
            eligibility is enabled by the administrator and supplier.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <CtaButton href="/find-products" primary>
              Find products to sell <ArrowRight size={16} strokeWidth={2.4} />
            </CtaButton>
            <CtaButton href="/request-quotation">
              Ask about dropshipping <ArrowRight size={16} strokeWidth={2.4} />
            </CtaButton>
          </div>
        </div>
      </section>

      <FooterNav />
    </main>
  );
}

/* ─────────── building blocks ─────────── */

function Section({
  title,
  caption,
  children,
}: {
  title: string;
  caption?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      style={{
        position: 'relative',
        zIndex: 1,
        padding: '28px 20px',
        maxWidth: 1160,
        margin: '0 auto',
        width: '100%',
      }}
    >
      <div style={{ marginBottom: 18 }}>
        {caption ? (
          <p
            style={{
              margin: 0,
              fontSize: 11,
              letterSpacing: '0.3em',
              textTransform: 'uppercase',
              fontWeight: 800,
              color: BRASS,
            }}
          >
            {caption}
          </p>
        ) : null}
        <h2
          style={{
            margin: '4px 0 0',
            fontSize: 'clamp(22px, 2.6vw, 28px)',
            fontWeight: 800,
            color: CREAM,
          }}
        >
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

function Step({
  n,
  Icon,
  title,
  children,
}: {
  n: number;
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        padding: '18px 16px',
        borderRadius: 14,
        border: `1px solid ${BRASS_HAIRLINE}`,
        background: CHARCOAL_CARD,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span
          aria-hidden="true"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 32,
            height: 32,
            borderRadius: '50%',
            background: BRASS,
            color: CHARCOAL,
            fontWeight: 800,
            fontSize: 13,
            boxShadow: `0 0 0 3px rgba(244,200,66,0.18)`,
          }}
        >
          {n}
        </span>
        <Icon size={18} strokeWidth={2.2} color={BRASS} />
      </div>
      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: CREAM }}>
        {title}
      </h3>
      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: CREAM_MUTED }}>
        {children}
      </p>
    </div>
  );
}

function BulletCard({ children }: { children: React.ReactNode }) {
  return (
    <li
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 10,
        padding: '14px 16px',
        borderRadius: 12,
        border: `1px solid ${BRASS_HAIRLINE}`,
        background: CHARCOAL_CARD,
        color: CREAM,
        fontSize: 13.5,
        lineHeight: 1.55,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 18,
          height: 18,
          borderRadius: '50%',
          background: BRASS,
          color: CHARCOAL,
          fontSize: 10,
          fontWeight: 900,
          flexShrink: 0,
          marginTop: 2,
        }}
      >
        ✓
      </span>
      <span>{children}</span>
    </li>
  );
}

function CategoryTile({
  Icon,
  label,
}: {
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>;
  label: string;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '14px 16px',
        borderRadius: 12,
        border: `1px solid ${BRASS_HAIRLINE}`,
        background: CHARCOAL_CARD,
        color: CREAM,
        fontSize: 13.5,
        fontWeight: 700,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 32,
          height: 32,
          borderRadius: '50%',
          background: BRASS,
          color: CHARCOAL,
          flexShrink: 0,
          boxShadow: `0 0 0 3px rgba(244,200,66,0.18)`,
        }}
      >
        <Icon size={16} strokeWidth={2.2} />
      </span>
      <span dangerouslySetInnerHTML={{ __html: label }} />
    </div>
  );
}

function LineItem({ label, body }: { label: string; body: React.ReactNode }) {
  return (
    <li
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        padding: '14px 16px',
        borderRadius: 12,
        border: `1px solid ${BRASS_HAIRLINE}`,
        background: CHARCOAL_CARD,
      }}
    >
      <span
        style={{
          fontSize: 11,
          fontWeight: 800,
          letterSpacing: '0.25em',
          textTransform: 'uppercase',
          color: BRASS,
        }}
      >
        {label}
      </span>
      <span style={{ fontSize: 13.5, lineHeight: 1.55, color: CREAM_MUTED }}>
        {body}
      </span>
    </li>
  );
}

function CtaButton({
  href,
  primary,
  children,
}: {
  href: string;
  primary?: boolean;
  children: React.ReactNode;
}) {
  const baseStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    padding: '13px 18px',
    borderRadius: 10,
    fontSize: 13,
    fontWeight: 800,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    textDecoration: 'none',
    cursor: 'pointer',
  };
  const primaryStyle: React.CSSProperties = {
    ...baseStyle,
    border: `1px solid ${BRASS_DEEP}`,
    background: `linear-gradient(180deg, ${BRASS} 0%, ${BRASS_DEEP} 100%)`,
    color: CHARCOAL,
    boxShadow:
      '0 10px 24px rgba(212,160,23,0.35), 0 1px 0 rgba(255,255,255,0.5) inset',
  };
  const ghostStyle: React.CSSProperties = {
    ...baseStyle,
    border: `1px solid ${BRASS_HAIRLINE}`,
    background: 'rgba(5,8,17,0.5)',
    color: CREAM,
  };
  return (
    <Link href={href} style={primary ? primaryStyle : ghostStyle}>
      {children}
    </Link>
  );
}
