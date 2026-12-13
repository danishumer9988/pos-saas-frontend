import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './landing-page.css';

const features = [
  ['Fast checkout', 'A focused point-of-sale screen for quick product lookup, carts and payment recording.'],
  ['Inventory visibility', 'Track products, stock movements and low-stock items from one workspace.'],
  ['Kitchen workflow', 'Keep incoming orders visible to the team as they move through preparation.'],
  ['Customers and suppliers', 'Keep customer and supplier records alongside day-to-day transactions.'],
  ['Reports', 'Review sales activity and operational summaries based on recorded business data.'],
  ['Team access', 'Give staff individual accounts and role-based access to the parts of the POS they use.'],
];

export function LandingPage() {
  const { isAuthenticated, loading } = useAuth();
  if (!loading && isAuthenticated) return <Navigate to="/dashboard" replace />;
  return <div className="marketing">
    <header className="marketing-nav"><Link className="marketing-brand" to="/">Tillo</Link><nav><a href="#features">Features</a><a href="#workflow">Workflow</a></nav><div className="marketing-actions"><Link className="marketing-login" to="/login">Log in</Link><Link className="marketing-cta" to="/signup">Create account</Link></div></header>
    <main>
      <section className="marketing-hero"><div className="marketing-copy"><span className="marketing-eyebrow">POINT OF SALE · INVENTORY · OPERATIONS</span><h1>Run your business from one clear, connected workspace.</h1><p>Take orders, manage products, follow stock and keep your team moving with a practical POS built for everyday operations.</p><div className="marketing-actions"><Link className="marketing-cta" to="/signup">Get started</Link><a className="marketing-secondary" href="#features">Explore features <span>↗</span></a></div><small>No trial or pricing claims. Create an account to set up your workspace.</small></div><div className="marketing-visual"><div className="visual-window"><div className="visual-top"><span/><span/><span/><b>Today at a glance</b></div><div className="visual-kpis"><div><small>Sales overview</small><strong>Live workspace</strong><em>Recorded activity</em></div><div><small>Inventory</small><strong>Stock control</strong><em>Products & movements</em></div></div><div className="visual-chart"><div className="chart-bars"><i/><i/><i/><i/><i/><i/><i/><i/></div><span>Operations overview</span></div><div className="visual-bottom"><span>Orders</span><b>Kitchen</b><span>Products</span><span>Reports</span></div></div><div className="visual-orbit orbit-one"/><div className="visual-orbit orbit-two"/></div></section>
      <section className="marketing-proof"><span>BUILT AROUND DAILY OPERATIONS</span><b>Checkout</b><b>Stock</b><b>Purchases</b><b>Team</b><b>Reporting</b></section>
      <section className="marketing-section" id="features"><div className="section-heading"><span>THE WORKSPACE</span><h2>Everything important, easier to follow.</h2><p>Tools are grouped around the work your team does every day.</p></div><div className="feature-grid">{features.map(([title, body], i) => <article className="feature-card" key={title}><span className="feature-number">0{i+1}</span><h3>{title}</h3><p>{body}</p></article>)}</div></section>
      <section className="marketing-workflow" id="workflow"><div><span>GET SET UP</span><h2>Start with your business. Build from there.</h2></div><ol><li><b>01</b><span><strong>Create your account</strong><small>Set up your owner account and business workspace.</small></span></li><li><b>02</b><span><strong>Add your products</strong><small>Organise categories, prices and inventory.</small></span></li><li><b>03</b><span><strong>Bring your team in</strong><small>Create staff accounts and assign the right access.</small></span></li></ol></section>
      <section className="marketing-final"><span>READY WHEN YOU ARE</span><h2>Bring your daily operations together.</h2><p>Create your account and configure the workspace around your business.</p><Link className="marketing-cta" to="/signup">Create your account <span>→</span></Link></section>
    </main><footer className="marketing-footer"><Link className="marketing-brand" to="/">Tillo</Link><small>Point of sale and business operations</small><small>© {new Date().getFullYear()} Tillo</small></footer>
  </div>;
}
