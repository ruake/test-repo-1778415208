export interface Certification {
  id: string;
  name: string;
  provider: string;
  description: string;
  questionCount: number;
  difficulty: string;
  tags: string[];
}

export interface CertificationQuestion {
  id: string;
  certId: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  domain?: string;
}

export const certifications: Certification[] = [
  { id: "cka", name: "Certified Kubernetes Administrator", provider: "CNCF", description: "Validate your knowledge of Kubernetes cluster administration", questionCount: 0, difficulty: "associate", tags: ["kubernetes", "cloud-native"] },
  { id: "ckad", name: "Certified Kubernetes Application Developer", provider: "CNCF", description: "Validate your knowledge of Kubernetes application development", questionCount: 0, difficulty: "associate", tags: ["kubernetes", "cloud-native"] },
  { id: "cks", name: "Certified Kubernetes Security Specialist", provider: "CNCF", description: "Validate your knowledge of Kubernetes security", questionCount: 0, difficulty: "professional", tags: ["kubernetes", "security"] },
  { id: "aws-saa", name: "AWS Solutions Architect Associate", provider: "AWS", description: "Validate your knowledge of AWS architecture", questionCount: 0, difficulty: "associate", tags: ["aws", "cloud"] },
  { id: "aws-dva", name: "AWS Developer Associate", provider: "AWS", description: "Validate your knowledge of AWS development", questionCount: 0, difficulty: "associate", tags: ["aws", "cloud"] },
  { id: "aws-soa", name: "AWS SysOps Administrator Associate", provider: "AWS", description: "Validate your knowledge of AWS operations", questionCount: 0, difficulty: "associate", tags: ["aws", "cloud"] },
  { id: "aws-dop", name: "AWS DevOps Engineer Professional", provider: "AWS", description: "Validate your knowledge of AWS DevOps practices", questionCount: 0, difficulty: "professional", tags: ["aws", "devops"] },
  { id: "aws-mls", name: "AWS Machine Learning Specialty", provider: "AWS", description: "Validate your knowledge of AWS ML services", questionCount: 0, difficulty: "professional", tags: ["aws", "ml"] },
  { id: "terraform-associate", name: "HashiCorp Terraform Associate", provider: "HashiCorp", description: "Validate your knowledge of Terraform", questionCount: 0, difficulty: "associate", tags: ["terraform", "iac"] },
];

export const certificationQuestions: Record<string, CertificationQuestion[]> = {
  "aws-saa": [
    { id: "1", certId: "aws-saa", question: "Which AWS service is best suited for hosting a static website with global CDN distribution?", options: ["EC2 with CloudFront", "S3 with CloudFront", "Lightsail", "Amplify"], correctIndex: 1, explanation: "Amazon S3 combined with CloudFront is the most cost-effective and scalable solution for static website hosting. S3 stores the files, while CloudFront caches them globally for low latency.", domain: "Design Resilient Architectures" },
    { id: "2", certId: "aws-saa", question: "What is the primary benefit of using Amazon RDS Multi-AZ deployments?", options: ["Automatic failover to standby", "Read scaling", "Lower cost", "Cross-region replication"], correctIndex: 0, explanation: "Multi-AZ deployments automatically replicate data to a standby DB instance in another Availability Zone, enabling automatic failover without data loss.", domain: "Resilient Architectures" },
    { id: "3", certId: "aws-saa", question: "Which AWS service provides unified billing across multiple AWS accounts?", options: ["AWS Organizations", "AWS Budgets", "Cost Explorer", "AWS Config"], correctIndex: 0, explanation: "AWS Organizations enables you to consolidate multiple AWS accounts into an organization and manage billing centrally.", domain: "Cost-Optimized Architectures" },
    { id: "4", certId: "aws-saa", question: "Which type of ElastiCache Redis node provides high availability with automatic failover?", options: ["Redis cluster mode disabled", "Redis cluster mode enabled", "Memcached", "Both A and B"], correctIndex: 1, explanation: "Redis cluster mode enabled provides sharding capabilities and automatic failover to replica nodes, ensuring high availability.", domain: "High-Performing Architectures" },
    { id: "5", certId: "aws-saa", question: "What does an Auto Scaling group use to determine when to scale?", options: ["CloudWatch Alarms only", "Scaling policies", "Scheduled actions only", "All of the above"], correctIndex: 3, explanation: "Auto Scaling groups can use CloudWatch alarms for dynamic scaling, scheduled actions for time-based scaling, and predictive scaling.", domain: "High-Performing Architectures" },
  ],
  "aws-dva": [
    { id: "1", certId: "aws-dva", question: "Which AWS service is best for CI/CD pipeline execution?", options: ["CodeCommit", "CodeBuild", "CodePipeline", "CodeDeploy"], correctIndex: 2, explanation: "CodePipeline orchestrates the entire CI/CD workflow by pulling code from CodeCommit, building with CodeBuild, and deploying with CodeDeploy.", domain: "Deployment" },
    { id: "2", certId: "aws-dva", question: "What is the purpose of AWS X-Ray?", options: ["Logging", "Monitoring", "Distributed tracing", "Alerting"], correctIndex: 2, explanation: "AWS X-Ray helps developers analyze and debug distributed applications, providing end-to-end tracing of requests.", domain: "Troubleshooting" },
    { id: "3", certId: "aws-dva", question: "Which IAM policy condition limits API access to specific IP ranges?", options: ["aws:SourceIp", "aws:RequestedRegion", "aws:PrincipalTag", "aws:CurrentTime"], correctIndex: 0, explanation: "The aws:SourceIp condition key allows you to restrict API access to requests from specific IP addresses or CIDR ranges.", domain: "Security" },
  ],
  terraform: [
    { id: "1", certId: "terraform", question: "What is the purpose of the terraform state file?", options: ["Configuration backup", "Infrastructure mapping", "Remote execution", "Access control"], correctIndex: 1, explanation: "Terraform uses the state file to map real-world resources to your configuration, tracking metadata and dependencies.", domain: "Terraform Basics" },
    { id: "2", certId: "terraform", question: "Which command initializes a Terraform working directory?", options: ["terraform plan", "terraform apply", "terraform init", "terraform validate"], correctIndex: 2, explanation: "terraform init initializes a working directory containing Terraform configuration files and downloads required providers.", domain: "Terraform Basics" },
    { id: "3", certId: "terraform", question: "What is a Terraform module?", options: ["A single resource", "A reusable configuration包装", "A remote state", "An output"], correctIndex: 1, explanation: "Terraform modules are reusable configuration packages that can be composed together to create infrastructure.", domain: "Modules" },
  ],
};

export async function fetchCertifications(): Promise<Certification[]> {
  return Promise.resolve(certifications);
}

export async function fetchCertificationQuestions(certId: string): Promise<CertificationQuestion[]> {
  return Promise.resolve(certificationQuestions[certId] ?? []);
}