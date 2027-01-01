import { NotFoundView } from '@/components/NotFoundView';

export default function ShareNotFound() {
  return (
    <NotFoundView
      code="404"
      eyebrow="Shared simulation"
      title="This shared simulation is not available."
      description="The link may be wrong, or the owner removed it from public view. You can still build and run your own flow in the simulator."
      actions={[
        { href: '/simulator', label: 'Open simulator', primary: true, icon: 'simulator' },
        { href: '/', label: 'Go home', icon: 'home' },
        { href: '/learn', label: 'Read the guides', icon: 'guides' },
      ]}
      hints={[
        'Ask the owner for a new share link.',
        'Check that the complete link was copied.',
      ]}
    />
  );
}
