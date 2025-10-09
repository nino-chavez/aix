-- Seed Script: Populate database with test data
-- Purpose: Create realistic test data for analytics dashboard

-- Clean existing data (for fresh start)
TRUNCATE llm_queries, llm_responses, citations, batch_executions, batch_execution_queries CASCADE;

-- Insert test queries (15 queries across different personas and stages)
-- Using default organization ID: 00000000-0000-0000-0000-000000000001
INSERT INTO llm_queries (id, org_id, query_text, persona_id, journey_stage, problem_focused, created_at) VALUES
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'What are the best practices for implementing data governance in enterprise organizations?', 'architect', 'awareness', true, NOW() - INTERVAL '30 days'),
  ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'How do I choose between Snowflake and Databricks for my data warehouse?', 'analyst', 'consideration', true, NOW() - INTERVAL '28 days'),
  ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'What are the key features of modern data catalogs?', 'engineer', 'awareness', false, NOW() - INTERVAL '25 days'),
  ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'Compare dbt vs Dataform for data transformation', 'engineer', 'consideration', true, NOW() - INTERVAL '22 days'),
  ('00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001', 'How to implement zero-trust security architecture?', 'architect', 'decision', true, NOW() - INTERVAL '20 days'),
  ('00000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001', 'What metrics should I track for API performance monitoring?', 'engineer', 'awareness', false, NOW() - INTERVAL '18 days'),
  ('00000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000001', 'Best practices for Kubernetes cluster management at scale', 'devops', 'consideration', true, NOW() - INTERVAL '15 days'),
  ('00000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000001', 'How to design a microservices architecture for e-commerce?', 'architect', 'awareness', true, NOW() - INTERVAL '12 days'),
  ('00000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000001', 'Compare AWS Lambda vs Google Cloud Functions vs Azure Functions', 'devops', 'consideration', true, NOW() - INTERVAL '10 days'),
  ('00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000001', 'What are the benefits of event-driven architecture?', 'architect', 'awareness', false, NOW() - INTERVAL '8 days'),
  ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 'How to implement continuous integration and deployment pipelines?', 'devops', 'consideration', true, NOW() - INTERVAL '6 days'),
  ('00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'What are the best tools for infrastructure as code?', 'devops', 'awareness', false, NOW() - INTERVAL '4 days'),
  ('00000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000001', 'How to optimize PostgreSQL query performance?', 'engineer', 'decision', true, NOW() - INTERVAL '2 days'),
  ('00000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-000000000001', 'Compare Redis vs Memcached for caching layer', 'engineer', 'consideration', true, NOW() - INTERVAL '1 day'),
  ('00000000-0000-0000-0000-000000000015', '00000000-0000-0000-0000-000000000001', 'What are the principles of domain-driven design?', 'architect', 'awareness', false, NOW());

-- Insert responses from all 4 providers for each query (60 responses total)
-- Claude responses (high quality, moderate cost, slower)
INSERT INTO llm_responses (query_id, provider, model, response_text, tokens_input, tokens_output, cost, latency_ms, created_at) VALUES
  ('00000000-0000-0000-0000-000000000001', 'claude', 'claude-3-5-sonnet-20241022', 'Data governance requires a comprehensive framework including data quality, metadata management, and access controls.', 45, 180, 0.0048, 1420, NOW() - INTERVAL '30 days'),
  ('00000000-0000-0000-0000-000000000002', 'claude', 'claude-3-5-sonnet-20241022', 'Both Snowflake and Databricks offer powerful capabilities. Consider your use case: Snowflake excels at data warehousing while Databricks is stronger for ML workloads.', 38, 165, 0.0042, 1380, NOW() - INTERVAL '28 days'),
  ('00000000-0000-0000-0000-000000000003', 'claude', 'claude-3-5-sonnet-20241022', 'Modern data catalogs provide metadata management, data lineage tracking, and search capabilities to help organizations discover and understand their data assets.', 32, 145, 0.0038, 1340, NOW() - INTERVAL '25 days'),
  ('00000000-0000-0000-0000-000000000004', 'claude', 'claude-3-5-sonnet-20241022', 'dbt and Dataform both enable SQL-based transformations. dbt has a larger community and more integrations, while Dataform offers native GCP integration.', 30, 140, 0.0036, 1320, NOW() - INTERVAL '22 days'),
  ('00000000-0000-0000-0000-000000000005', 'claude', 'claude-3-5-sonnet-20241022', 'Zero-trust security assumes no implicit trust and requires verification for every access request, regardless of source location.', 28, 135, 0.0034, 1300, NOW() - INTERVAL '20 days'),
  ('00000000-0000-0000-0000-000000000006', 'claude', 'claude-3-5-sonnet-20241022', 'Key API performance metrics include response time (p50, p95, p99), throughput (requests/second), error rate, and availability.', 26, 130, 0.0032, 1280, NOW() - INTERVAL '18 days'),
  ('00000000-0000-0000-0000-000000000007', 'claude', 'claude-3-5-sonnet-20241022', 'Kubernetes cluster management at scale requires automation, monitoring, and proper resource allocation strategies.', 35, 155, 0.0040, 1360, NOW() - INTERVAL '15 days'),
  ('00000000-0000-0000-0000-000000000008', 'claude', 'claude-3-5-sonnet-20241022', 'Microservices architecture for e-commerce should separate services by domain (catalog, cart, checkout, inventory) with clear boundaries.', 40, 170, 0.0045, 1400, NOW() - INTERVAL '12 days'),
  ('00000000-0000-0000-0000-000000000009', 'claude', 'claude-3-5-sonnet-20241022', 'AWS Lambda, Google Cloud Functions, and Azure Functions all offer serverless compute with differences in pricing, cold start times, and ecosystem integration.', 42, 175, 0.0047, 1410, NOW() - INTERVAL '10 days'),
  ('00000000-0000-0000-0000-000000000010', 'claude', 'claude-3-5-sonnet-20241022', 'Event-driven architecture enables loose coupling, scalability, and real-time processing capabilities for modern applications.', 28, 135, 0.0034, 1300, NOW() - INTERVAL '8 days'),
  ('00000000-0000-0000-0000-000000000011', 'claude', 'claude-3-5-sonnet-20241022', 'CI/CD pipelines automate build, test, and deployment processes using tools like Jenkins, GitLab CI, or GitHub Actions.', 32, 145, 0.0038, 1340, NOW() - INTERVAL '6 days'),
  ('00000000-0000-0000-0000-000000000012', 'claude', 'claude-3-5-sonnet-20241022', 'Popular infrastructure as code tools include Terraform for multi-cloud, Pulumi for programming language support, and CloudFormation for AWS-specific workloads.', 30, 140, 0.0036, 1320, NOW() - INTERVAL '4 days'),
  ('00000000-0000-0000-0000-000000000013', 'claude', 'claude-3-5-sonnet-20241022', 'PostgreSQL query optimization involves analyzing execution plans, creating appropriate indexes, and optimizing query structure for better performance.', 28, 135, 0.0034, 1300, NOW() - INTERVAL '2 days'),
  ('00000000-0000-0000-0000-000000000014', 'claude', 'claude-3-5-sonnet-20241022', 'Redis offers richer data structures and persistence options, while Memcached provides simpler key-value caching with potentially better performance for basic use cases.', 35, 155, 0.0040, 1360, NOW() - INTERVAL '1 day'),
  ('00000000-0000-0000-0000-000000000015', 'claude', 'claude-3-5-sonnet-20241022', 'Domain-driven design focuses on modeling software around business domains with concepts like bounded contexts, aggregates, and ubiquitous language.', 28, 135, 0.0034, 1300, NOW());

-- Gemini responses (moderate quality, low cost, fast)
INSERT INTO llm_responses (query_id, provider, model, response_text, tokens_input, tokens_output, cost, latency_ms, created_at) VALUES
  ('00000000-0000-0000-0000-000000000001', 'gemini', 'gemini-1.5-pro', 'Data governance includes policies for data quality, security, and compliance.', 45, 120, 0.0015, 750, NOW() - INTERVAL '30 days'),
  ('00000000-0000-0000-0000-000000000002', 'gemini', 'gemini-1.5-pro', 'Snowflake is better for traditional BI, Databricks for ML/AI workloads.', 38, 115, 0.0014, 720, NOW() - INTERVAL '28 days'),
  ('00000000-0000-0000-0000-000000000003', 'gemini', 'gemini-1.5-pro', 'Data catalogs help discover and manage data assets with metadata and search.', 32, 110, 0.0013, 700, NOW() - INTERVAL '25 days'),
  ('00000000-0000-0000-0000-000000000004', 'gemini', 'gemini-1.5-pro', 'dbt is more popular with better community support, Dataform integrates natively with BigQuery.', 30, 108, 0.0012, 680, NOW() - INTERVAL '22 days'),
  ('00000000-0000-0000-0000-000000000005', 'gemini', 'gemini-1.5-pro', 'Zero-trust verifies all access requests regardless of network location.', 28, 105, 0.0011, 660, NOW() - INTERVAL '20 days'),
  ('00000000-0000-0000-0000-000000000006', 'gemini', 'gemini-1.5-pro', 'Track latency, throughput, error rates, and SLA compliance for APIs.', 26, 102, 0.0010, 640, NOW() - INTERVAL '18 days'),
  ('00000000-0000-0000-0000-000000000007', 'gemini', 'gemini-1.5-pro', 'Use automation tools and monitoring solutions for large Kubernetes deployments.', 35, 112, 0.0013, 690, NOW() - INTERVAL '15 days'),
  ('00000000-0000-0000-0000-000000000008', 'gemini', 'gemini-1.5-pro', 'Separate services by business capability (products, orders, payments, shipping).', 40, 118, 0.0014, 730, NOW() - INTERVAL '12 days'),
  ('00000000-0000-0000-0000-000000000009', 'gemini', 'gemini-1.5-pro', 'All three platforms offer similar serverless capabilities with different pricing and ecosystems.', 42, 120, 0.0015, 740, NOW() - INTERVAL '10 days'),
  ('00000000-0000-0000-0000-000000000010', 'gemini', 'gemini-1.5-pro', 'Events enable loose coupling and asynchronous communication between services.', 28, 105, 0.0011, 660, NOW() - INTERVAL '8 days'),
  ('00000000-0000-0000-0000-000000000011', 'gemini', 'gemini-1.5-pro', 'Use CI/CD tools like Jenkins, CircleCI, or GitHub Actions for automation.', 32, 110, 0.0013, 700, NOW() - INTERVAL '6 days'),
  ('00000000-0000-0000-0000-000000000012', 'gemini', 'gemini-1.5-pro', 'Terraform and Ansible are popular choices for infrastructure as code.', 30, 108, 0.0012, 680, NOW() - INTERVAL '4 days'),
  ('00000000-0000-0000-0000-000000000013', 'gemini', 'gemini-1.5-pro', 'Add indexes, optimize queries, and use EXPLAIN to analyze PostgreSQL performance.', 28, 105, 0.0011, 660, NOW() - INTERVAL '2 days'),
  ('00000000-0000-0000-0000-000000000014', 'gemini', 'gemini-1.5-pro', 'Redis supports advanced data types, Memcached is simpler and faster for basic caching.', 35, 112, 0.0013, 690, NOW() - INTERVAL '1 day'),
  ('00000000-0000-0000-0000-000000000015', 'gemini', 'gemini-1.5-pro', 'DDD models software around business domains with strategic and tactical patterns.', 28, 105, 0.0011, 660, NOW());

-- GPT-4 responses (good quality, moderate-high cost, moderate speed)
INSERT INTO llm_responses (query_id, provider, model, response_text, tokens_input, tokens_output, cost, latency_ms, created_at) VALUES
  ('00000000-0000-0000-0000-000000000001', 'gpt4', 'gpt-4-turbo-2024-04-09', 'Enterprise data governance frameworks establish policies, standards, and procedures for managing data assets across the organization.', 45, 150, 0.0042, 1150, NOW() - INTERVAL '30 days'),
  ('00000000-0000-0000-0000-000000000002', 'gpt4', 'gpt-4-turbo-2024-04-09', 'Choose Snowflake for SQL analytics and data warehousing, Databricks for unified analytics including ML and AI workloads.', 38, 145, 0.0040, 1120, NOW() - INTERVAL '28 days'),
  ('00000000-0000-0000-0000-000000000003', 'gpt4', 'gpt-4-turbo-2024-04-09', 'Data catalogs centralize metadata, enable data discovery, track lineage, and facilitate collaboration across data teams.', 32, 140, 0.0038, 1100, NOW() - INTERVAL '25 days'),
  ('00000000-0000-0000-0000-000000000004', 'gpt4', 'gpt-4-turbo-2024-04-09', 'dbt offers extensive community resources and flexibility, while Dataform provides seamless Google Cloud integration and SQLX syntax.', 30, 138, 0.0037, 1080, NOW() - INTERVAL '22 days'),
  ('00000000-0000-0000-0000-000000000005', 'gpt4', 'gpt-4-turbo-2024-04-09', 'Zero-trust architecture requires continuous verification, least privilege access, and assumes breach scenarios in security design.', 28, 135, 0.0036, 1060, NOW() - INTERVAL '20 days'),
  ('00000000-0000-0000-0000-000000000006', 'gpt4', 'gpt-4-turbo-2024-04-09', 'Monitor latency percentiles (p50, p95, p99), request rate, error rate, and saturation for comprehensive API performance visibility.', 26, 132, 0.0035, 1040, NOW() - INTERVAL '18 days'),
  ('00000000-0000-0000-0000-000000000007', 'gpt4', 'gpt-4-turbo-2024-04-09', 'Implement GitOps workflows, use cluster autoscaling, deploy comprehensive monitoring, and establish disaster recovery procedures.', 35, 142, 0.0039, 1110, NOW() - INTERVAL '15 days'),
  ('00000000-0000-0000-0000-000000000008', 'gpt4', 'gpt-4-turbo-2024-04-09', 'Design microservices around bounded contexts: catalog service, shopping cart, order management, payment processing, and inventory control.', 40, 148, 0.0041, 1140, NOW() - INTERVAL '12 days'),
  ('00000000-0000-0000-0000-000000000009', 'gpt4', 'gpt-4-turbo-2024-04-09', 'Each platform offers similar FaaS capabilities with differences in pricing models, language support, and vendor lock-in considerations.', 42, 150, 0.0042, 1150, NOW() - INTERVAL '10 days'),
  ('00000000-0000-0000-0000-000000000010', 'gpt4', 'gpt-4-turbo-2024-04-09', 'Event-driven systems provide scalability, resilience, and enable building responsive, distributed applications with loose coupling.', 28, 135, 0.0036, 1060, NOW() - INTERVAL '8 days'),
  ('00000000-0000-0000-0000-000000000011', 'gpt4', 'gpt-4-turbo-2024-04-09', 'Establish automated pipelines with source control integration, automated testing, deployment gates, and rollback capabilities.', 32, 140, 0.0038, 1100, NOW() - INTERVAL '6 days'),
  ('00000000-0000-0000-0000-000000000012', 'gpt4', 'gpt-4-turbo-2024-04-09', 'Terraform for multi-cloud, AWS CDK for AWS-native TypeScript/Python, Pulumi for general-purpose programming languages.', 30, 138, 0.0037, 1080, NOW() - INTERVAL '4 days'),
  ('00000000-0000-0000-0000-000000000013', 'gpt4', 'gpt-4-turbo-2024-04-09', 'Analyze query plans with EXPLAIN ANALYZE, create covering indexes, partition large tables, and optimize joins and aggregations.', 28, 135, 0.0036, 1060, NOW() - INTERVAL '2 days'),
  ('00000000-0000-0000-0000-000000000014', 'gpt4', 'gpt-4-turbo-2024-04-09', 'Redis provides advanced features like pub/sub and complex data structures, Memcached offers simplicity and raw performance for key-value caching.', 35, 142, 0.0039, 1110, NOW() - INTERVAL '1 day'),
  ('00000000-0000-0000-0000-000000000015', 'gpt4', 'gpt-4-turbo-2024-04-09', 'DDD emphasizes modeling based on business domain knowledge, using patterns like entities, value objects, aggregates, and bounded contexts.', 28, 135, 0.0036, 1060, NOW());

-- Perplexity responses (excellent citation quality, low cost, very fast)
INSERT INTO llm_responses (query_id, provider, model, response_text, tokens_input, tokens_output, cost, latency_ms, created_at) VALUES
  ('00000000-0000-0000-0000-000000000001', 'perplexity', 'sonar-pro', 'Data governance frameworks include data quality management, metadata standards, access control policies, and compliance requirements.', 45, 130, 0.0008, 580, NOW() - INTERVAL '30 days'),
  ('00000000-0000-0000-0000-000000000002', 'perplexity', 'sonar-pro', 'Snowflake excels at data warehousing with separation of storage and compute, while Databricks specializes in unified analytics and ML.', 38, 125, 0.0007, 560, NOW() - INTERVAL '28 days'),
  ('00000000-0000-0000-0000-000000000003', 'perplexity', 'sonar-pro', 'Modern data catalogs provide automated metadata collection, data lineage visualization, and collaborative features for data discovery.', 32, 120, 0.0006, 540, NOW() - INTERVAL '25 days'),
  ('00000000-0000-0000-0000-000000000004', 'perplexity', 'sonar-pro', 'dbt offers extensive documentation and community packages, while Dataform provides native BigQuery integration and SQLX syntax.', 30, 118, 0.0006, 520, NOW() - INTERVAL '22 days'),
  ('00000000-0000-0000-0000-000000000005', 'perplexity', 'sonar-pro', 'Zero-trust security eliminates implicit trust, requires identity verification for all access, and implements least privilege principles.', 28, 115, 0.0005, 500, NOW() - INTERVAL '20 days'),
  ('00000000-0000-0000-0000-000000000006', 'perplexity', 'sonar-pro', 'Essential API metrics include response time (latency), requests per second (throughput), error rates, and uptime/availability.', 26, 112, 0.0005, 480, NOW() - INTERVAL '18 days'),
  ('00000000-0000-0000-0000-000000000007', 'perplexity', 'sonar-pro', 'Scale Kubernetes clusters with horizontal pod autoscaling, cluster autoscaling, resource quotas, and comprehensive monitoring solutions.', 35, 122, 0.0006, 550, NOW() - INTERVAL '15 days'),
  ('00000000-0000-0000-0000-000000000008', 'perplexity', 'sonar-pro', 'Decompose e-commerce into services: product catalog, shopping cart, order processing, payment gateway, inventory, and shipping.', 40, 128, 0.0007, 570, NOW() - INTERVAL '12 days'),
  ('00000000-0000-0000-0000-000000000009', 'perplexity', 'sonar-pro', 'AWS Lambda, Google Cloud Functions, and Azure Functions offer similar serverless capabilities with platform-specific integrations and pricing.', 42, 130, 0.0008, 580, NOW() - INTERVAL '10 days'),
  ('00000000-0000-0000-0000-000000000010', 'perplexity', 'sonar-pro', 'Event-driven architectures enable asynchronous communication, improved scalability, and decoupled system components.', 28, 115, 0.0005, 500, NOW() - INTERVAL '8 days'),
  ('00000000-0000-0000-0000-000000000011', 'perplexity', 'sonar-pro', 'Implement CI/CD with automated testing, continuous integration servers, deployment automation, and monitoring feedback loops.', 32, 120, 0.0006, 540, NOW() - INTERVAL '6 days'),
  ('00000000-0000-0000-0000-000000000012', 'perplexity', 'sonar-pro', 'Leading IaC tools include Terraform for multi-cloud environments, Ansible for configuration management, and cloud-specific solutions.', 30, 118, 0.0006, 520, NOW() - INTERVAL '4 days'),
  ('00000000-0000-0000-0000-000000000013', 'perplexity', 'sonar-pro', 'Optimize PostgreSQL with proper indexing, query plan analysis, connection pooling, and regular VACUUM operations.', 28, 115, 0.0005, 500, NOW() - INTERVAL '2 days'),
  ('00000000-0000-0000-0000-000000000014', 'perplexity', 'sonar-pro', 'Redis supports complex data structures and persistence, Memcached provides pure in-memory caching with simpler operations.', 35, 122, 0.0006, 550, NOW() - INTERVAL '1 day'),
  ('00000000-0000-0000-0000-000000000015', 'perplexity', 'sonar-pro', 'Domain-driven design focuses on business domain modeling, bounded contexts, entities, value objects, and aggregates.', 28, 115, 0.0005, 500, NOW());

-- Insert citations (vary number per response, focusing on high-quality sources)
-- Citations for query 1 responses (data governance)
INSERT INTO citations (response_id, url, domain, title, snippet, position, citation_type, created_at) VALUES
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000001' AND provider = 'claude'), 'https://www.gartner.com/en/information-technology/glossary/data-governance', 'www.gartner.com', 'Data Governance - Gartner', 'Data governance is a comprehensive framework...', 1, 'markdown', NOW() - INTERVAL '30 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000001' AND provider = 'claude'), 'https://www.ibm.com/topics/data-governance', 'www.ibm.com', 'What is Data Governance?', 'Learn about data governance frameworks...', 2, 'markdown', NOW() - INTERVAL '30 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000001' AND provider = 'gemini'), 'https://docs.aws.amazon.com/wellarchitected/latest/data-governance-lens/', 'docs.aws.amazon.com', 'Data Governance Lens', 'AWS Well-Architected Framework for data governance...', 1, 'markdown', NOW() - INTERVAL '30 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000001' AND provider = 'gpt4'), 'https://www.cio.com/article/data-governance-best-practices.html', 'www.cio.com', 'Data Governance Best Practices', 'Implementing effective data governance...', 1, 'markdown', NOW() - INTERVAL '30 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000001' AND provider = 'perplexity'), 'https://www.dataversity.net/what-is-data-governance/', 'www.dataversity.net', 'What is Data Governance?', 'Data governance ensures proper data management...', 1, 'markdown', NOW() - INTERVAL '30 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000001' AND provider = 'perplexity'), 'https://www.talend.com/resources/data-governance/', 'www.talend.com', 'Data Governance Guide', 'Complete guide to implementing data governance...', 2, 'markdown', NOW() - INTERVAL '30 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000001' AND provider = 'perplexity'), 'https://mitsloan.mit.edu/ideas-made-to-matter/data-governance-explained', 'mitsloan.mit.edu', 'Data Governance Explained', 'MIT Sloan overview of data governance principles...', 3, 'markdown', NOW() - INTERVAL '30 days');

-- Citations for query 2 (Snowflake vs Databricks)
INSERT INTO citations (response_id, url, domain, title, snippet, position, citation_type, created_at) VALUES
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000002' AND provider = 'claude'), 'https://www.snowflake.com/product/', 'www.snowflake.com', 'Snowflake Data Cloud', 'Cloud data platform features and capabilities...', 1, 'markdown', NOW() - INTERVAL '28 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000002' AND provider = 'claude'), 'https://www.databricks.com/product/lakehouse', 'www.databricks.com', 'Databricks Lakehouse Platform', 'Unified analytics platform for data and AI...', 2, 'markdown', NOW() - INTERVAL '28 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000002' AND provider = 'gemini'), 'https://cloud.google.com/blog/products/data-analytics/snowflake-vs-databricks', 'cloud.google.com', 'Snowflake vs Databricks Comparison', 'Detailed comparison of both platforms...', 1, 'markdown', NOW() - INTERVAL '28 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000002' AND provider = 'gpt4'), 'https://www.integrate.io/blog/snowflake-vs-databricks/', 'www.integrate.io', 'Snowflake vs Databricks: Key Differences', 'In-depth analysis of platform differences...', 1, 'markdown', NOW() - INTERVAL '28 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000002' AND provider = 'perplexity'), 'https://www.reddit.com/r/dataengineering/comments/snowflake_vs_databricks/', 'www.reddit.com', 'Data Engineering Community Discussion', 'Real-world experiences with both platforms...', 1, 'markdown', NOW() - INTERVAL '28 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000002' AND provider = 'perplexity'), 'https://www.mckinsey.com/capabilities/mckinsey-digital/our-insights/cloud-data-platforms', 'www.mckinsey.com', 'Cloud Data Platforms Analysis', 'McKinsey insights on modern data platforms...', 2, 'markdown', NOW() - INTERVAL '28 days');

-- Additional citations for other queries (sampling key domains)
INSERT INTO citations (response_id, url, domain, title, snippet, position, citation_type, created_at) VALUES
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000003' AND provider = 'claude'), 'https://www.alation.com/product/data-catalog/', 'www.alation.com', 'Data Catalog Features', 'Modern data catalog capabilities...', 1, 'markdown', NOW() - INTERVAL '25 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000003' AND provider = 'perplexity'), 'https://atlan.com/data-catalog/', 'atlan.com', 'What is a Data Catalog?', 'Comprehensive guide to data catalogs...', 1, 'markdown', NOW() - INTERVAL '25 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000004' AND provider = 'claude'), 'https://www.getdbt.com/product/what-is-dbt/', 'www.getdbt.com', 'What is dbt?', 'Analytics engineering with dbt...', 1, 'markdown', NOW() - INTERVAL '22 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000004' AND provider = 'perplexity'), 'https://cloud.google.com/dataform', 'cloud.google.com', 'Dataform by Google Cloud', 'SQL-based data transformation in BigQuery...', 1, 'markdown', NOW() - INTERVAL '22 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000005' AND provider = 'claude'), 'https://www.cloudflare.com/learning/security/glossary/what-is-zero-trust/', 'www.cloudflare.com', 'Zero Trust Security Explained', 'Understanding zero trust principles...', 1, 'markdown', NOW() - INTERVAL '20 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000005' AND provider = 'perplexity'), 'https://www.nist.gov/publications/zero-trust-architecture', 'www.nist.gov', 'NIST Zero Trust Architecture', 'Federal zero trust security standards...', 1, 'markdown', NOW() - INTERVAL '20 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000006' AND provider = 'perplexity'), 'https://www.datadoghq.com/knowledge-center/api-monitoring/', 'www.datadoghq.com', 'API Monitoring Best Practices', 'Key metrics for API performance...', 1, 'markdown', NOW() - INTERVAL '18 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000007' AND provider = 'claude'), 'https://kubernetes.io/docs/concepts/cluster-administration/', 'kubernetes.io', 'Kubernetes Cluster Administration', 'Official Kubernetes administration guide...', 1, 'markdown', NOW() - INTERVAL '15 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000007' AND provider = 'perplexity'), 'https://www.cncf.io/blog/kubernetes-best-practices/', 'www.cncf.io', 'Kubernetes Best Practices', 'CNCF guidance on K8s management...', 1, 'markdown', NOW() - INTERVAL '15 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000008' AND provider = 'claude'), 'https://microservices.io/patterns/microservices.html', 'microservices.io', 'Microservices Architecture Patterns', 'Comprehensive microservices patterns...', 1, 'markdown', NOW() - INTERVAL '12 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000008' AND provider = 'perplexity'), 'https://martinfowler.com/articles/microservices.html', 'martinfowler.com', 'Microservices by Martin Fowler', 'Definitive guide to microservices...', 1, 'markdown', NOW() - INTERVAL '12 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000009' AND provider = 'perplexity'), 'https://aws.amazon.com/lambda/', 'aws.amazon.com', 'AWS Lambda', 'Serverless compute service by AWS...', 1, 'markdown', NOW() - INTERVAL '10 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000009' AND provider = 'perplexity'), 'https://cloud.google.com/functions', 'cloud.google.com', 'Google Cloud Functions', 'Event-driven serverless functions...', 2, 'markdown', NOW() - INTERVAL '10 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000010' AND provider = 'perplexity'), 'https://www.confluent.io/learn/event-driven-architecture/', 'www.confluent.io', 'Event-Driven Architecture Guide', 'Building event-driven systems...', 1, 'markdown', NOW() - INTERVAL '8 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000011' AND provider = 'claude'), 'https://www.atlassian.com/continuous-delivery/principles/continuous-integration-vs-delivery-vs-deployment', 'www.atlassian.com', 'CI/CD Explained', 'Understanding CI/CD pipelines...', 1, 'markdown', NOW() - INTERVAL '6 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000012' AND provider = 'perplexity'), 'https://www.terraform.io/', 'www.terraform.io', 'Terraform by HashiCorp', 'Infrastructure as code tool...', 1, 'markdown', NOW() - INTERVAL '4 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000013' AND provider = 'claude'), 'https://www.postgresql.org/docs/current/performance-tips.html', 'www.postgresql.org', 'PostgreSQL Performance Tips', 'Official PostgreSQL performance guide...', 1, 'markdown', NOW() - INTERVAL '2 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000013' AND provider = 'perplexity'), 'https://stackoverflow.com/questions/tagged/postgresql-performance', 'stackoverflow.com', 'PostgreSQL Performance Questions', 'Community answers on PostgreSQL optimization...', 2, 'markdown', NOW() - INTERVAL '2 days'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000014' AND provider = 'claude'), 'https://redis.io/docs/get-started/', 'redis.io', 'Redis Documentation', 'Getting started with Redis...', 1, 'markdown', NOW() - INTERVAL '1 day'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000014' AND provider = 'perplexity'), 'https://memcached.org/', 'memcached.org', 'Memcached Official Site', 'High-performance distributed memory cache...', 2, 'markdown', NOW() - INTERVAL '1 day'),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000015' AND provider = 'claude'), 'https://martinfowler.com/bliki/DomainDrivenDesign.html', 'martinfowler.com', 'Domain-Driven Design by Martin Fowler', 'Introduction to DDD concepts...', 1, 'markdown', NOW()),
  ((SELECT id FROM llm_responses WHERE query_id = '00000000-0000-0000-0000-000000000015' AND provider = 'perplexity'), 'https://www.domainlanguage.com/ddd/', 'www.domainlanguage.com', 'Domain Language - DDD', 'Eric Evans'' domain-driven design resources...', 1, 'markdown', NOW());

-- Verify seed data
SELECT
  'Queries' as table_name,
  COUNT(*) as record_count
FROM llm_queries
UNION ALL
SELECT
  'Responses',
  COUNT(*)
FROM llm_responses
UNION ALL
SELECT
  'Citations',
  COUNT(*)
FROM citations;
