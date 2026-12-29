import React from 'react';
import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';

/** Shared footer for all public pages (no pricing/subscription links yet). */
export const SiteFooter: React.FC = () => {
  return (
    <footer className="border-t border-line bg-panel mt-auto">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[12px] text-muted">
        <div className="flex items-center gap-2">
          <Layers className="w-3.5 h-3.5 text-faint shrink-0" />
          <span>© {new Date().getFullYear()} Janut Simulator · Visual flow and system logic modeler</span>
        </div>
        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center gap-x-5 gap-y-2"
        >
          <Link to="/docs" className="hover:text-ink transition-colors">
            Docs
          </Link>
          <Link to="/mcp" className="hover:text-ink transition-colors">
            MCP setup
          </Link>
          <Link to="/about" className="hover:text-ink transition-colors">
            About
          </Link>
          <Link to="/faq" className="hover:text-ink transition-colors">
            FAQ
          </Link>
          <Link to="/contact" className="hover:text-ink transition-colors">
            Contact
          </Link>
          <Link to="/privacy" className="hover:text-ink transition-colors">
            Privacy
          </Link>
          <Link to="/terms" className="hover:text-ink transition-colors">
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  );
};
