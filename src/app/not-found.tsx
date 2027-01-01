import { NotFoundView } from '@/components/NotFoundView';

export default function NotFound() {
  return (
    <NotFoundView
      code="404"
      eyebrow="Page not found"
      title="This page is not in the flow."
      description="The page you asked for does not exist, or it moved. Check the address, or start again from one of these places."
      actions={[
        { href: '/', label: 'Go home', primary: true, icon: 'home' },
        { href: '/simulator', label: 'Open simulator', icon: 'simulator' },
        { href: '/learn', label: 'Read the guides', icon: 'guides' },
      ]}
      hints={[
        'A page address may have changed after an update.',
        'The link may be cut off in the middle when it was copied.',
      ]}
    />
  );
}
