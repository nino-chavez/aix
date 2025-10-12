import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import BrowserOnly from '@docusaurus/BrowserOnly';

// SVG Icon Components
const RocketIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2L2 7l10 5 10-5-10-5z"/>
    <polyline points="2 17 12 22 22 17"/>
    <polyline points="2 12 12 17 22 12"/>
  </svg>
);

const BookIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
  </svg>
);

const LightbulbIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/>
    <path d="M9 18h6"/>
    <path d="M10 22h4"/>
  </svg>
);

const SettingsIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3"/>
    <path d="M12 1v6m0 6v6m9-9h-6m-6 0H3"/>
  </svg>
);

// HomePage component that can use color mode (client-side only)
function HomePageContent({isDark}: {isDark: boolean}): ReactNode {
  return (
    <div style={{
        minHeight: '100vh',
        background: isDark ? '#000000' : '#FFFFFF',
        color: isDark ? '#FFFFFF' : '#000000',
        position: 'relative',
        overflowX: 'hidden'
      }}>
        {/* Vercel-style grid background */}
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundImage: isDark
              ? 'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)'
              : 'linear-gradient(rgba(0,0,0,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.05) 1px, transparent 1px)',
            backgroundSize: '50px 50px',
            pointerEvents: 'none',
            zIndex: 0
          }}
        />

        {/* Gradient orbs */}
        <div
          style={{
            position: 'fixed',
            width: '600px',
            height: '600px',
            borderRadius: '50%',
            filter: 'blur(100px)',
            opacity: isDark ? 0.15 : 0.08,
            pointerEvents: 'none',
            zIndex: 0,
            background: 'linear-gradient(to bottom right, #3b82f6, #9333ea)',
            top: '-300px',
            right: '-200px'
          }}
        />
        <div
          style={{
            position: 'fixed',
            width: '600px',
            height: '600px',
            borderRadius: '50%',
            filter: 'blur(100px)',
            opacity: isDark ? 0.15 : 0.08,
            pointerEvents: 'none',
            zIndex: 0,
            background: 'linear-gradient(to bottom right, #ec4899, #9333ea)',
            bottom: '-300px',
            left: '-200px'
          }}
        />

        <main style={{ position: 'relative', zIndex: 10, maxWidth: '1400px', margin: '0 auto', padding: '6rem 3rem' }}>
          {/* Header */}
          <header style={{ marginBottom: '4rem', textAlign: 'center' }}>
            <div style={{
              display: 'inline-block',
              marginBottom: '2rem',
              padding: '0.5rem 1.5rem',
              background: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(91, 124, 255, 0.1)',
              border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(91, 124, 255, 0.2)',
              borderRadius: '9999px',
              fontSize: '0.875rem',
              fontWeight: 600,
              letterSpacing: '0.05em',
              color: isDark ? 'rgba(255, 255, 255, 0.9)' : '#5B7CFF'
            }}>
              AIQ DOCUMENTATION
            </div>

            <Heading as="h1" style={{
              fontSize: 'clamp(2.5rem, 8vw, 4.5rem)',
              fontWeight: 700,
              marginBottom: '1.5rem',
              lineHeight: 1.1,
              background: isDark
                ? 'linear-gradient(to bottom, #FFFFFF, rgba(255, 255, 255, 0.7))'
                : 'linear-gradient(to bottom, #000000, rgba(0, 0, 0, 0.7))',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>
              Everything you need to master AIQ
            </Heading>

            <p style={{
              fontSize: '1.5rem',
              color: isDark ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)',
              fontWeight: 400,
              maxWidth: '800px',
              margin: '0 auto',
              lineHeight: 1.6
            }}>
              Comprehensive guides, tutorials, and API references for measuring and improving your brand's visibility in AI-generated answers.
            </p>
          </header>

          {/* Quick Start Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem', marginBottom: '4rem' }}>
            {[
              {
                icon: <RocketIcon />,
                title: 'Quick Start',
                description: 'Get up and running with AIQ in under 5 minutes',
                link: '/getting-started/quick-start',
                badge: 'Start Here'
              },
              {
                icon: <BookIcon />,
                title: 'User Guide',
                description: 'Learn how to use every feature of the AIQ platform',
                link: '/category/user-guide'
              },
              {
                icon: <LightbulbIcon />,
                title: 'Concepts',
                description: 'Understand AEO, GEO, and AI answer intelligence',
                link: '/category/concepts'
              },
              {
                icon: <SettingsIcon />,
                title: 'Configuration',
                description: 'Set up API keys, budgets, and organization settings',
                link: '/getting-started/configuration'
              }
            ].map((item) => (
              <Link
                key={item.title}
                to={item.link}
                style={{
                  textDecoration: 'none',
                  color: 'inherit',
                  borderRadius: '12px',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)',
                  background: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
                  padding: '2rem',
                  transition: 'all 0.3s ease',
                  position: 'relative',
                  overflow: 'hidden'
                }}
                className="docs-card"
              >
                {item.badge && (
                  <div style={{
                    position: 'absolute',
                    top: '1rem',
                    right: '1rem',
                    padding: '0.25rem 0.75rem',
                    background: 'rgba(91, 124, 255, 0.2)',
                    border: '1px solid rgba(91, 124, 255, 0.4)',
                    borderRadius: '6px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: '#7590FF'
                  }}>
                    {item.badge}
                  </div>
                )}

                <div style={{ marginBottom: '1rem', color: '#5B7CFF' }}>
                  {item.icon}
                </div>

                <div style={{ position: 'relative' }}>
                  <h3 style={{
                    fontSize: '1.5rem',
                    fontWeight: 600,
                    marginBottom: '0.75rem',
                    color: isDark ? '#FFFFFF' : '#000000'
                  }}>
                    {item.title}
                  </h3>
                  <p style={{
                    fontSize: '1rem',
                    color: isDark ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)',
                    lineHeight: 1.6,
                    margin: 0
                  }}>
                    {item.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          {/* Feature Sections */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2rem', marginTop: '6rem' }}>
            {/* Workflows */}
            <div style={{
              borderRadius: '12px',
              border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)',
              background: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
              padding: '2.5rem'
            }}>
              <h2 style={{
                fontSize: '1.75rem',
                fontWeight: 600,
                marginBottom: '1.5rem',
                color: isDark ? '#FFFFFF' : '#000000'
              }}>
                End-to-End Workflows
              </h2>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {[
                  { title: 'Query Discovery', link: '/workflows/query-discovery' },
                  { title: 'Content Strategy', link: '/workflows/content-strategy' },
                  { title: 'Competitive Analysis', link: '/workflows/competitive-analysis' }
                ].map((workflow) => (
                  <li key={workflow.title} style={{ marginBottom: '1rem' }}>
                    <Link
                      to={workflow.link}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        padding: '0.75rem',
                        borderRadius: '8px',
                        textDecoration: 'none',
                        color: isDark ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                        fontSize: '1rem',
                        transition: 'all 0.2s ease'
                      }}
                      className="workflow-link"
                    >
                      <svg style={{ width: '20px', height: '20px', marginRight: '0.75rem', color: '#5B7CFF', flexShrink: 0 }} viewBox="0 0 16 16" fill="none">
                        <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      {workflow.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Developer Resources */}
            <div style={{
              borderRadius: '12px',
              border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)',
              background: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
              padding: '2.5rem'
            }}>
              <h2 style={{
                fontSize: '1.75rem',
                fontWeight: 600,
                marginBottom: '1.5rem',
                color: isDark ? '#FFFFFF' : '#000000'
              }}>
                Developer Resources
              </h2>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {[
                  { title: 'Scheduled Reports API', link: '/developer-guide/scheduled-reports-api' },
                  { title: 'GitHub Repository', link: 'https://github.com/signal-x-studio/aiq', external: true },
                  { title: 'Report Issues', link: 'https://github.com/signal-x-studio/aiq/issues', external: true }
                ].map((resource) => (
                  <li key={resource.title} style={{ marginBottom: '1rem' }}>
                    <Link
                      to={resource.link}
                      {...(resource.external && { target: '_blank', rel: 'noopener noreferrer' })}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        padding: '0.75rem',
                        borderRadius: '8px',
                        textDecoration: 'none',
                        color: isDark ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                        fontSize: '1rem',
                        transition: 'all 0.2s ease'
                      }}
                      className="workflow-link"
                    >
                      <svg style={{ width: '20px', height: '20px', marginRight: '0.75rem', color: '#5B7CFF', flexShrink: 0 }} viewBox="0 0 16 16" fill="none">
                        <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span style={{ flex: 1 }}>{resource.title}</span>
                      {resource.external && (
                        <svg style={{ width: '14px', height: '14px', opacity: 0.5, flexShrink: 0 }} viewBox="0 0 16 16" fill="none">
                          <path d="M11 3h2v2M13 3L7 9M13 8v5H3V3h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* CTA Section */}
          <div style={{
            marginTop: '8rem',
            textAlign: 'center',
            padding: '4rem 2rem',
            borderRadius: '16px',
            border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)',
            background: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '1px',
              background: isDark
                ? 'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent)'
                : 'linear-gradient(90deg, transparent, rgba(0, 0, 0, 0.2), transparent)'
            }} />

            <h2 style={{
              fontSize: '2rem',
              fontWeight: 600,
              marginBottom: '1rem',
              color: isDark ? '#FFFFFF' : '#000000'
            }}>
              Ready to get started?
            </h2>
            <p style={{
              fontSize: '1.125rem',
              color: isDark ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)',
              marginBottom: '2rem',
              maxWidth: '600px',
              margin: '0 auto 2rem'
            }}>
              Launch AIQ and start measuring your Answer Intelligence Quotient today.
            </p>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <a
                href="https://aiq.signalx.studio/dashboard/analytics"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '1rem 2rem',
                  background: '#5B7CFF',
                  border: '1px solid #5B7CFF',
                  borderRadius: '8px',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  textDecoration: 'none',
                  fontSize: '1rem',
                  transition: 'all 0.2s ease'
                }}
                className="primary-button"
              >
                Launch AIQ
                <svg style={{ width: '16px', height: '16px', marginLeft: '0.5rem' }} viewBox="0 0 16 16" fill="none">
                  <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </a>

              <Link
                to="/intro"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '1rem 2rem',
                  background: 'transparent',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.2)' : '1px solid rgba(0, 0, 0, 0.2)',
                  borderRadius: '8px',
                  color: isDark ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.9)',
                  fontWeight: 600,
                  textDecoration: 'none',
                  fontSize: '1rem',
                  transition: 'all 0.2s ease'
                }}
                className="secondary-button"
              >
                Read Documentation
              </Link>
            </div>
          </div>
        </main>

        {/* Custom hover styles */}
        <style>{`
          .docs-card:hover {
            background: ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)'} !important;
            border-color: rgba(91, 124, 255, 0.3) !important;
            transform: translateY(-4px);
            box-shadow: 0 10px 20px -5px ${isDark ? 'rgba(0, 0, 0, 0.4)' : 'rgba(0, 0, 0, 0.1)'};
          }

          .workflow-link:hover {
            background: ${isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(91, 124, 255, 0.05)'} !important;
            color: #5B7CFF !important;
          }

          .primary-button:hover {
            background: #4B6BE6 !important;
            border-color: #4B6BE6 !important;
            transform: translateY(-2px);
            box-shadow: 0 10px 15px -3px rgba(91, 124, 255, 0.3);
          }

          .secondary-button:hover {
            background: ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)'} !important;
            border-color: ${isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.3)'} !important;
            transform: translateY(-2px);
          }
        `}</style>
      </div>
  );
}

export default function Home(): ReactNode {
  const {siteConfig} = useDocusaurusContext();

  return (
    <Layout
      title="Documentation"
      description="Comprehensive documentation for AIQ - Answer Intelligence Quotient platform">
      <BrowserOnly fallback={<HomePageContent isDark={true} />}>
        {() => {
          // Import color mode hook only on client side
          const {useColorMode} = require('@docusaurus/theme-common');
          const {colorMode} = useColorMode();
          return <HomePageContent isDark={colorMode === 'dark'} />;
        }}
      </BrowserOnly>
    </Layout>
  );
}
