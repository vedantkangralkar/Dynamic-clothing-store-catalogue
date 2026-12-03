import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'

/** Session 1 stubs. Real pages are built in Session 2 (Home, Shop, Item) and Session 3 (Contact). */
const Stub = ({ title, text }: { title: string; text: string }) => (
  <section className="space-y-2">
    <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
    <p className="max-w-prose text-stone-600">{text}</p>
  </section>
)

export const Home = () => <Stub title="Welcome" text="Our catalog is on its way. Browse the shop soon." />
export const Shop = () => <Stub title="Shop" text="Browse by category. Coming soon." />
export const ItemPage = () => <Stub title="Item" text="Item details are coming soon." />
export const Contact = () => <Stub title="Contact" text="Store details are coming soon." />
export const NotFound = () => (
  <section className="space-y-4">
    <h1 className="text-4xl font-semibold tracking-tight">Page not found</h1>
    <p className="text-stone-600">That page does not exist or has moved.</p>
    <Link to="/"><Button variant="secondary">Back to home</Button></Link>
  </section>
)
