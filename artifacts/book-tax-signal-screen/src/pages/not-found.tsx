import { Link } from 'wouter';
import { PageHeading } from '@/components/screen/states';
import { usePageTitle } from '@/hooks/use-screen-data';

export default function NotFound() {
  usePageTitle('Page not found');
  return (
    <>
      <PageHeading title="This page does not exist">
        <p>The address may be mistyped, or the page may have moved.</p>
      </PageHeading>
      <Link href="/" className="btn btn-primary mt-6" data-testid="link-not-found-home">
        Go to company lookup
      </Link>
    </>
  );
}
