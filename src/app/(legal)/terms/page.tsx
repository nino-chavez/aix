import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Terms of Service | AIX',
  description: 'Terms of Service for AIX - Answer Intelligence Experience',
}

export default function TermsOfServicePage() {
  return (
    <article className="prose prose-neutral dark:prose-invert max-w-none">
          <h1>Terms of Service</h1>
          <p className="text-muted-foreground"><strong>Last Updated:</strong> November 29, 2024</p>

          <p>
            These Terms of Service ("Terms") govern your access to and use of AIX - Answer
            Intelligence Experience (the "Service") operated by Signal X Studio ("we," "our," or "us").
          </p>

          <p>
            By accessing or using the Service, you agree to be bound by these Terms. If you
            do not agree, do not use the Service.
          </p>

          <hr />

          <h2>1. Acceptance of Terms</h2>

          <p>By creating an account or using the Service, you represent that:</p>
          <ul>
            <li>You are at least 18 years old</li>
            <li>You have the authority to enter into these Terms</li>
            <li>Your use complies with all applicable laws and regulations</li>
          </ul>

          <p>
            If you are using the Service on behalf of an organization, you represent that you
            have authority to bind that organization to these Terms.
          </p>

          <hr />

          <h2>2. Description of Service</h2>

          <p>
            AIX (Answer Intelligence Experience) is an AI Answer Engine Optimization (AEO) platform
            that measures and analyzes brand visibility in AI-generated search responses. The
            Service provides:
          </p>
          <ul>
            <li>Brand visibility measurement across AI platforms (ChatGPT, Gemini, Perplexity, Claude)</li>
            <li>Competitive benchmarking and citation analysis</li>
            <li>AEO readiness scores and content gap analysis</li>
            <li>Historical trend tracking and reporting</li>
            <li>ROI tracking and optimization recommendations</li>
          </ul>

          <p>We reserve the right to modify, suspend, or discontinue the Service at any time without notice.</p>

          <hr />

          <h2>3. User Accounts</h2>

          <h3>3.1 Account Creation</h3>
          <p>To use certain features, you must create an account. You agree to:</p>
          <ul>
            <li>Provide accurate and complete information</li>
            <li>Maintain the security of your account credentials</li>
            <li>Promptly update any changes to your information</li>
            <li>Accept responsibility for all activities under your account</li>
          </ul>

          <h3>3.2 Account Security</h3>
          <p>
            You are responsible for maintaining the confidentiality of your login credentials.
            Notify us immediately of any unauthorized access to your account.
          </p>

          <h3>3.3 API Keys</h3>
          <p>
            You may provide API keys for third-party services. You are responsible for
            maintaining the security of these keys and any charges incurred through their use.
          </p>

          <hr />

          <h2>4. Acceptable Use</h2>

          <p>You agree not to:</p>
          <ul>
            <li>Violate any applicable laws or regulations</li>
            <li>Infringe on intellectual property rights of others</li>
            <li>Transmit malware, viruses, or harmful code</li>
            <li>Attempt to gain unauthorized access to our systems</li>
            <li>Interfere with or disrupt the Service</li>
            <li>Use the Service for illegal, fraudulent, or harmful purposes</li>
            <li>Scrape, crawl, or use automated means to access the Service without permission</li>
            <li>Exceed reasonable API usage limits or abuse third-party provider APIs</li>
            <li>Use the Service to harm competitors through false or misleading analysis</li>
            <li>Share account access with unauthorized users</li>
          </ul>

          <p>We may terminate or suspend your access for violations of these terms.</p>

          <hr />

          <h2>5. Intellectual Property</h2>

          <h3>5.1 Our Intellectual Property</h3>
          <p>
            The Service, including its original content, features, and functionality, is owned
            by Signal X Studio and protected by copyright, trademark, and other intellectual
            property laws.
          </p>

          <h3>5.2 Your Content</h3>
          <p>
            You retain ownership of content you submit to the Service ("User Content"). By
            submitting User Content, you grant us a non-exclusive, worldwide, royalty-free
            license to use, reproduce, modify, and display such content solely for the purpose
            of operating and providing the Service.
          </p>

          <p>
            You represent that you have all necessary rights to grant this license and that
            your User Content does not violate any third-party rights.
          </p>

          <hr />

          <h2>6. Third-Party Services and AI</h2>

          <h3>6.1 Third-Party Integrations</h3>
          <p>
            The Service integrates with third-party AI providers (OpenAI, Anthropic, Google,
            Perplexity) and SEO data providers (Moz, Ahrefs). Your use of such integrations
            is subject to those third parties' terms and policies.
          </p>

          <h3>6.2 Artificial Intelligence</h3>
          <p>
            The Service analyzes responses from AI systems to measure brand visibility. You
            understand that:
          </p>
          <ul>
            <li>AI responses vary and may change over time</li>
            <li>AEO scores and metrics are estimates based on available data</li>
            <li>We do not control the AI providers' algorithms or outputs</li>
            <li>Analysis results should inform, not replace, your marketing strategy decisions</li>
          </ul>

          <p>
            <strong>AI Output Disclaimer:</strong> AI-generated analysis is provided for
            informational purposes only. We do not guarantee the accuracy, completeness, or
            reliability of AI outputs. You are responsible for reviewing and verifying any
            analysis before relying on it for business decisions.
          </p>

          <hr />

          <h2>7. Payment Terms</h2>

          <p>
            Certain features of the Service may require payment. If you subscribe to a paid plan:
          </p>
          <ul>
            <li>You agree to pay all fees associated with your selected plan</li>
            <li>Fees are billed in advance on a recurring basis</li>
            <li>You authorize us to charge your payment method on file</li>
            <li>Refunds are provided in accordance with our refund policy</li>
          </ul>

          <p>
            API costs for third-party services (OpenAI, Anthropic, etc.) are tracked and
            displayed but billed separately by those providers based on your own API keys.
          </p>

          <hr />

          <h2>8. Data and Privacy</h2>

          <p>
            Your use of the Service is also governed by our{' '}
            <a href="/privacy">Privacy Policy</a>. By using the Service, you consent to the
            practices described therein.
          </p>

          <h3>8.1 Data Security</h3>
          <ul>
            <li>API keys are encrypted at rest using AES-256-GCM</li>
            <li>Data is transmitted over encrypted connections (HTTPS/TLS)</li>
            <li>Multi-tenant isolation is enforced via Row-Level Security</li>
            <li>We implement industry-standard security practices</li>
          </ul>

          <h3>8.2 Data Ownership</h3>
          <p>
            You retain ownership of your data. We do not claim ownership of data you upload
            or generate through the Service.
          </p>

          <hr />

          <h2>9. Disclaimer of Warranties</h2>

          <p>
            THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND,
            EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO IMPLIED WARRANTIES OF
            MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
          </p>

          <p>WE DO NOT WARRANT THAT:</p>
          <ul>
            <li>The Service will be uninterrupted or error-free</li>
            <li>Defects will be corrected</li>
            <li>The Service is free of viruses or harmful components</li>
            <li>AEO scores or analysis will be accurate or produce desired results</li>
            <li>AI provider responses will remain consistent over time</li>
          </ul>

          <hr />

          <h2>10. Limitation of Liability</h2>

          <p>
            TO THE MAXIMUM EXTENT PERMITTED BY LAW, SIGNAL X STUDIO SHALL NOT BE LIABLE FOR
            ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY
            LOSS OF PROFITS OR REVENUES, WHETHER INCURRED DIRECTLY OR INDIRECTLY, OR ANY
            LOSS OF DATA, USE, GOODWILL, OR OTHER INTANGIBLE LOSSES RESULTING FROM:
          </p>
          <ul>
            <li>Your use or inability to use the Service</li>
            <li>Any unauthorized access to your data</li>
            <li>Inaccuracies in AEO scores or analysis</li>
            <li>Business decisions made based on Service outputs</li>
            <li>Changes to third-party AI provider algorithms or availability</li>
            <li>API costs incurred through use of the Service</li>
          </ul>

          <p>
            IN NO EVENT SHALL OUR TOTAL LIABILITY EXCEED THE AMOUNT YOU PAID US IN THE TWELVE
            (12) MONTHS PRECEDING THE CLAIM, OR ONE HUNDRED DOLLARS ($100), WHICHEVER IS GREATER.
          </p>

          <hr />

          <h2>11. Indemnification</h2>

          <p>
            You agree to indemnify, defend, and hold harmless Signal X Studio and its officers,
            directors, employees, and agents from any claims, damages, losses, liabilities,
            and expenses (including reasonable attorneys' fees) arising from:
          </p>
          <ul>
            <li>Your use of the Service</li>
            <li>Your violation of these Terms</li>
            <li>Your violation of any rights of another party</li>
            <li>Your User Content</li>
          </ul>

          <hr />

          <h2>12. Termination</h2>

          <h3>12.1 Termination by You</h3>
          <p>
            You may terminate your account at any time by contacting us or using the account
            deletion feature if available.
          </p>

          <h3>12.2 Termination by Us</h3>
          <p>
            We may terminate or suspend your access immediately, without prior notice, for
            any reason, including breach of these Terms.
          </p>

          <h3>12.3 Effect of Termination</h3>
          <p>Upon termination:</p>
          <ul>
            <li>Your right to use the Service ceases immediately</li>
            <li>We may delete your account and data after a reasonable period</li>
            <li>Provisions that by their nature should survive will survive termination</li>
          </ul>

          <hr />

          <h2>13. Dispute Resolution</h2>

          <h3>13.1 Governing Law</h3>
          <p>
            These Terms are governed by the laws of the State of Illinois, United States,
            without regard to conflict of law principles.
          </p>

          <h3>13.2 Informal Resolution</h3>
          <p>
            Before filing a claim, you agree to attempt to resolve disputes informally by
            contacting us at hello@signalx.studio.
          </p>

          <h3>13.3 Jurisdiction</h3>
          <p>
            Any legal action arising from these Terms shall be brought exclusively in the
            state or federal courts located in Illinois, and you consent to the personal
            jurisdiction of such courts.
          </p>

          <hr />

          <h2>14. General Provisions</h2>

          <h3>14.1 Entire Agreement</h3>
          <p>
            These Terms, together with the Privacy Policy, constitute the entire agreement
            between you and Signal X Studio regarding the Service.
          </p>

          <h3>14.2 Waiver</h3>
          <p>
            Our failure to enforce any right or provision of these Terms will not be considered
            a waiver of those rights.
          </p>

          <h3>14.3 Severability</h3>
          <p>
            If any provision of these Terms is held to be invalid or unenforceable, the
            remaining provisions will remain in effect.
          </p>

          <h3>14.4 Assignment</h3>
          <p>
            You may not assign or transfer these Terms without our prior written consent.
            We may assign our rights and obligations without restriction.
          </p>

          <h3>14.5 Modifications</h3>
          <p>
            We reserve the right to modify these Terms at any time. We will provide notice
            of material changes by posting the updated Terms and updating the "Last Updated"
            date. Your continued use of the Service after changes become effective constitutes
            acceptance of the revised Terms.
          </p>

          <hr />

          <h2>15. Contact Us</h2>

          <p>If you have questions about these Terms, please contact us:</p>

          <p>
            <strong>Signal X Studio</strong><br />
            Email: hello@signalx.studio
          </p>

          <hr />

          <p><em>These Terms of Service are effective as of November 29, 2024.</em></p>
    </article>
  )
}
