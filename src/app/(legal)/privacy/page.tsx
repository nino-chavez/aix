import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Privacy Policy | AIX',
  description: 'Privacy Policy for AIX - Answer Intelligence Experience',
}

export default function PrivacyPolicyPage() {
  return (
    <article className="prose prose-neutral dark:prose-invert max-w-none">
          <h1>Privacy Policy</h1>
          <p className="text-muted-foreground"><strong>Last Updated:</strong> November 29, 2024</p>

          <p>
            Signal X Studio ("we," "our," or "us") operates AIX - Answer Intelligence Experience
            (the "Service"). This Privacy Policy explains how we collect, use, disclose, and
            safeguard your information when you use our Service.
          </p>

          <p>
            By using the Service, you agree to the collection and use of information in
            accordance with this policy.
          </p>

          <hr />

          <h2>1. Information We Collect</h2>

          <h3>1.1 Information You Provide</h3>
          <ul>
            <li><strong>Account Information:</strong> Email address, name, and organization name when you create an account</li>
            <li><strong>Profile Information:</strong> Any additional information you add to your profile</li>
            <li><strong>User Content:</strong> Queries, brand names, competitor data, and content you submit for AEO analysis</li>
            <li><strong>API Keys:</strong> Third-party API keys you provide for integrations (stored encrypted)</li>
            <li><strong>Organization Data:</strong> Company information, domains, and competitive benchmarking data</li>
          </ul>

          <h3>1.2 Information Collected Automatically</h3>
          <ul>
            <li><strong>Usage Data:</strong> Pages visited, features used, queries executed, time spent</li>
            <li><strong>Device Information:</strong> Browser type, operating system, device identifiers</li>
            <li><strong>Log Data:</strong> IP address, access times, and referring URLs</li>
            <li><strong>Analytics Data:</strong> AEO scores, citation rates, competitive metrics, and historical trends</li>
            <li><strong>Cost Tracking:</strong> API usage and associated costs for your queries</li>
          </ul>

          <h3>1.3 Information from Third Parties</h3>
          <p>We may receive information from third-party services you connect to your account, including domain authority metrics from SEO providers.</p>

          <hr />

          <h2>2. How We Use Your Information</h2>

          <p>We use collected information to:</p>
          <ul>
            <li>Provide, maintain, and improve the Service</li>
            <li>Process your AEO analysis queries and generate reports</li>
            <li>Calculate and display your Answer Intelligence Experience scores</li>
            <li>Send administrative messages, updates, and security alerts</li>
            <li>Respond to your comments, questions, and support requests</li>
            <li>Monitor and analyze usage patterns and trends</li>
            <li>Detect, prevent, and address technical issues and fraud</li>
            <li>Generate scheduled reports and email notifications</li>
          </ul>

          <hr />

          <h2>3. Third-Party Services</h2>

          <h3>3.1 Infrastructure and Analytics</h3>
          <p>We use the following third-party services that may collect information:</p>
          <ul>
            <li><strong>Supabase:</strong> Database, authentication, and real-time features</li>
            <li><strong>Vercel:</strong> Hosting and analytics</li>
            <li><strong>Sentry:</strong> Error tracking and performance monitoring</li>
            <li><strong>Resend:</strong> Email delivery for reports and notifications</li>
          </ul>

          <h3>3.2 Artificial Intelligence Services</h3>
          <p>
            <strong>Important:</strong> Our Service uses third-party AI providers to analyze your
            queries and measure brand visibility in AI-generated responses. When you use
            AI-powered features, your input may be sent to:
          </p>
          <ul>
            <li><strong>Anthropic (Claude):</strong> For AI response analysis and citation tracking</li>
            <li><strong>OpenAI (GPT-4):</strong> For AI response analysis and embeddings</li>
            <li><strong>Google (Gemini):</strong> For AI response analysis</li>
            <li><strong>Perplexity:</strong> For AI search response analysis</li>
          </ul>

          <p><strong>What this means for you:</strong></p>
          <ul>
            <li>Your queries and brand data are processed by these AI providers to generate AEO metrics</li>
            <li>We do not control how these providers handle data beyond our agreements with them</li>
            <li>These providers have their own privacy policies governing data use</li>
            <li>We do not use your data to train AI models; however, third-party providers may have their own policies</li>
          </ul>

          <h3>3.3 SEO Data Providers</h3>
          <ul>
            <li><strong>Moz:</strong> Domain authority metrics</li>
            <li><strong>Ahrefs:</strong> Domain rating metrics</li>
            <li><strong>Google Trends:</strong> Search trend data</li>
          </ul>

          <h3>3.4 Data Sub-Processors</h3>
          <table>
            <thead>
              <tr>
                <th>Service</th>
                <th>Purpose</th>
                <th>Data Processed</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Supabase</td>
                <td>Database & Auth</td>
                <td>Account data, queries, analytics</td>
              </tr>
              <tr>
                <td>Vercel</td>
                <td>Hosting</td>
                <td>Access logs, performance data</td>
              </tr>
              <tr>
                <td>Sentry</td>
                <td>Error Tracking</td>
                <td>Error logs, stack traces</td>
              </tr>
              <tr>
                <td>Resend</td>
                <td>Email Delivery</td>
                <td>Email addresses, report content</td>
              </tr>
              <tr>
                <td>OpenAI</td>
                <td>AI Analysis</td>
                <td>Queries, brand names</td>
              </tr>
              <tr>
                <td>Anthropic</td>
                <td>AI Analysis</td>
                <td>Queries, brand names</td>
              </tr>
              <tr>
                <td>Google</td>
                <td>AI Analysis</td>
                <td>Queries, brand names</td>
              </tr>
              <tr>
                <td>Perplexity</td>
                <td>AI Analysis</td>
                <td>Queries, brand names</td>
              </tr>
            </tbody>
          </table>

          <hr />

          <h2>4. Data Security</h2>

          <p>We implement appropriate technical and organizational measures to protect your information:</p>
          <ul>
            <li><strong>Encryption at Rest:</strong> API keys and sensitive data are encrypted using AES-256-GCM</li>
            <li><strong>Encryption in Transit:</strong> All data is transmitted over HTTPS/TLS</li>
            <li><strong>Row-Level Security:</strong> Multi-tenant data isolation via Supabase RLS policies</li>
            <li><strong>Access Controls:</strong> Role-based access within organizations</li>
            <li><strong>Secure Authentication:</strong> Supabase Auth with secure session management</li>
          </ul>

          <p>
            While we strive to protect your information, no method of transmission over the
            Internet or electronic storage is 100% secure. We cannot guarantee absolute security.
          </p>

          <hr />

          <h2>5. Data Retention</h2>

          <p>
            We retain your personal information for as long as your account is active or as
            needed to provide the Service. We will retain and use your information as necessary to:
          </p>
          <ul>
            <li>Comply with legal obligations</li>
            <li>Resolve disputes</li>
            <li>Enforce our agreements</li>
          </ul>

          <p>You may request deletion of your account and associated data at any time by contacting us.</p>

          <hr />

          <h2>6. Your Rights</h2>

          <p>Depending on your location, you may have the following rights:</p>
          <ul>
            <li><strong>Access:</strong> Request a copy of your personal information</li>
            <li><strong>Correction:</strong> Request correction of inaccurate information</li>
            <li><strong>Deletion:</strong> Request deletion of your personal information</li>
            <li><strong>Portability:</strong> Request a portable copy of your data</li>
            <li><strong>Objection:</strong> Object to certain processing of your information</li>
            <li><strong>Restriction:</strong> Request restriction of processing</li>
          </ul>

          <p>To exercise these rights, contact us at hello@signalx.studio.</p>

          <h3>6.1 California Residents (CCPA)</h3>
          <p>If you are a California resident, you have additional rights under the California Consumer Privacy Act:</p>
          <ul>
            <li>Right to know what personal information is collected</li>
            <li>Right to know if personal information is sold or disclosed</li>
            <li>Right to opt-out of the sale of personal information</li>
            <li>Right to non-discrimination for exercising your rights</li>
          </ul>

          <p>We do not sell personal information to third parties.</p>

          <hr />

          <h2>7. Children's Privacy</h2>

          <p>
            The Service is not intended for children under 13 years of age. We do not knowingly
            collect personal information from children under 13. If you are a parent or guardian
            and believe your child has provided us with personal information, please contact us.
          </p>

          <hr />

          <h2>8. International Data Transfers</h2>

          <p>
            Your information may be transferred to and maintained on servers located outside
            of your country. By using the Service, you consent to such transfers.
          </p>

          <hr />

          <h2>9. Changes to This Policy</h2>

          <p>
            We may update this Privacy Policy from time to time. We will notify you of any
            changes by posting the new policy on this page and updating the "Last Updated" date.
          </p>

          <p>
            Your continued use of the Service after changes become effective constitutes
            acceptance of the revised policy.
          </p>

          <hr />

          <h2>10. Contact Us</h2>

          <p>If you have questions about this Privacy Policy, please contact us:</p>

          <p>
            <strong>Signal X Studio</strong><br />
            Email: hello@signalx.studio
          </p>

          <hr />

          <p><em>This Privacy Policy is effective as of November 29, 2024.</em></p>
    </article>
  )
}
