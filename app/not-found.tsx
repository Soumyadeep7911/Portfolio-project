import PageTitle from "@/components/PageTitle";
import TransitionLink from "@/components/TransitionLink";

export default function NotFound() {
  return (
    <section className="page page--not-found">
      <PageTitle title="404" crumbs={["HOME", "404"]} />

      <div className="page__body">
        <p className="kicker">[ ERROR · ROUTE_NOT_FOUND ]</p>
        <h2 className="statement statement--sm">SIGNAL LOST IN THE GRID.</h2>
        <p className="lede">The page you requested does not exist or has been moved.</p>

        <div className="cta">
          <TransitionLink href="/" className="btn">
            RETURN HOME ↗
          </TransitionLink>
        </div>
      </div>
    </section>
  );
}
