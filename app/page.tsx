import { Ask } from '@/components/care/ask';
import { aiEnabled } from '@/lib/care/ai';

export default function Page() {
  return <Ask ai={aiEnabled()} />;
}
