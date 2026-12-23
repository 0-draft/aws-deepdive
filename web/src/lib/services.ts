// AWS names one service several ways: a tag in a feed, a long name in a blog, a short one in a title.
// Each line is the name used on this site, then the other ways it shows up.
const LIST = `
Amazon API Gateway
Amazon Athena
Amazon Aurora
Amazon Bedrock | Bedrock
Amazon Bedrock AgentCore | AgentCore
Amazon CloudFront | CloudFront
Amazon CloudWatch | amazon-cloudwatch-logs | CloudWatch
Amazon Cognito
Amazon Connect
Amazon DocumentDB
Amazon DynamoDB | DynamoDB
Amazon EBS | amazon-elastic-block-store | Amazon Elastic Block Store
Amazon EC2 | EC2 | Amazon Elastic Compute Cloud
Amazon ECR | amazon-elastic-container-registry | Amazon Elastic Container Registry
Amazon ECS | Amazon Elastic Container Service
Amazon EFS | Amazon Elastic File System
Amazon EKS | Amazon Elastic Kubernetes Service | EKS
Amazon ElastiCache
Amazon EMR
Amazon EventBridge
Amazon FSx | amazon-fsx-for-openzfs | amazon-fsx-for-netapp-ontap | amazon-fsx-for-lustre | amazon-fsx-for-windows
Amazon GameLift
Amazon GuardDuty
Amazon Inspector
Amazon Kinesis
Amazon Lightsail
Amazon Location Service
Amazon Macie
Amazon MQ
Amazon MSK | Amazon Managed Streaming for Apache Kafka
Amazon MWAA | Amazon Managed Workflows for Apache Airflow
Amazon Neptune
Amazon Nova
Amazon OpenSearch Service | Amazon OpenSearch
Amazon Q
Amazon Quick | amazon-quicksight | Amazon QuickSight
Amazon RDS | amazon-rds-for-sql-server | amazon-rds-for-oracle | amazon-rds-for-postgresql | amazon-rds-for-mysql | amazon-rds-for-db2 | Amazon Relational Database Service
Amazon Redshift
Amazon Route 53
Amazon S3 | amazon-simple-storage-service | Amazon Simple Storage Service
Amazon SageMaker | amazon-sagemaker-studio | amazon-sagemaker-jumpstart
Amazon SES | Amazon Simple Email Service
Amazon SNS | Amazon Simple Notification Service
Amazon SQS | Amazon Simple Queue Service
Amazon Timestream
Amazon Verified Permissions
Amazon VPC | amazon-virtual-private-cloud
Amazon WorkSpaces
AWS Amplify
AWS AppSync
AWS Backup
AWS Batch
AWS Billing | aws-cost-explorer | aws-billing-and-cost-management
AWS Certificate Manager
AWS Clean Rooms
AWS CloudFormation
AWS CloudTrail
AWS CodeBuild
AWS CodePipeline
AWS Compute Optimizer
AWS Config
AWS Control Tower
AWS Direct Connect
AWS Elastic Beanstalk
AWS Elemental | aws-elemental-mediatailor | aws-elemental-mediaconvert | aws-elemental-medialive | aws-elemental-mediapackage | aws-elemental-mediaconnect
AWS Fargate
AWS Glue
AWS HealthLake
AWS IAM | aws-identity-and-access-management | AWS Identity and Access Management
AWS IAM Identity Center | IAM Identity Center
AWS IoT | aws-iot-core | aws-iot-sitewise | aws-iot-greengrass
AWS KMS | aws-key-management-service | AWS Key Management Service
AWS Lake Formation
AWS Lambda
AWS Marketplace
AWS Network Firewall
AWS Organizations
AWS Outposts
AWS PrivateLink
AWS Secrets Manager
AWS Security Hub
AWS Shield
AWS Step Functions
AWS Systems Manager
AWS Transfer Family
AWS Transform
AWS WAF
Kiro
`;

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const table = LIST.trim()
  .split("\n")
  .map((line) => line.split(" | "));

const bySlug = new Map(table.flatMap(([name, ...rest]) => [name, ...rest].map((a) => [slug(a), name])));

const patterns = table.map(([name, ...rest]) => ({
  name,
  test: new RegExp(
    `\\b(${[name, ...rest]
      .filter((a) => /[A-Z]/.test(a))
      .map((a) => a.replace(/ /g, "\\s+"))
      .join("|")})\\b`,
  ),
}));

export const nameFromSlug = (s: string) => bySlug.get(slug(s));

export const titleServices = (text: string) =>
  patterns.filter((p) => p.test.test(text)).map((p) => p.name);
