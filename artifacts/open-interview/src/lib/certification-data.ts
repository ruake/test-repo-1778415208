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
  { id: "cka", name: "Certified Kubernetes Administrator", provider: "CNCF", description: "Validate your knowledge of Kubernetes cluster administration", questionCount: 5, difficulty: "associate", tags: ["kubernetes", "cloud-native"] },
  { id: "ckad", name: "Certified Kubernetes Application Developer", provider: "CNCF", description: "Validate your knowledge of Kubernetes application development", questionCount: 4, difficulty: "associate", tags: ["kubernetes", "cloud-native"] },
  { id: "cks", name: "Certified Kubernetes Security Specialist", provider: "CNCF", description: "Validate your knowledge of Kubernetes security", questionCount: 3, difficulty: "professional", tags: ["kubernetes", "security"] },
  { id: "aws-saa", name: "AWS Solutions Architect Associate", provider: "AWS", description: "Validate your knowledge of AWS architecture", questionCount: 5, difficulty: "associate", tags: ["aws", "cloud"] },
  { id: "aws-dva", name: "AWS Developer Associate", provider: "AWS", description: "Validate your knowledge of AWS development", questionCount: 3, difficulty: "associate", tags: ["aws", "cloud"] },
  { id: "aws-soa", name: "AWS SysOps Administrator Associate", provider: "AWS", description: "Validate your knowledge of AWS operations", questionCount: 3, difficulty: "associate", tags: ["aws", "cloud"] },
  { id: "aws-dop", name: "AWS DevOps Engineer Professional", provider: "AWS", description: "Validate your knowledge of AWS DevOps practices", questionCount: 3, difficulty: "professional", tags: ["aws", "devops"] },
  { id: "aws-mls", name: "AWS Machine Learning Specialty", provider: "AWS", description: "Validate your knowledge of AWS ML services", questionCount: 3, difficulty: "professional", tags: ["aws", "ml"] },
  { id: "terraform-associate", name: "HashiCorp Terraform Associate", provider: "HashiCorp", description: "Validate your knowledge of Terraform", questionCount: 3, difficulty: "associate", tags: ["terraform", "iac"] },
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
  "aws-mls": [
    { id: "1", certId: "aws-mls", question: "Which AWS service is best for building, training, and deploying ML models at scale?", options: ["SageMaker", "Comprehend", "Rekognition", "Lex"], correctIndex: 0, explanation: "Amazon SageMaker is a fully managed service that provides every developer and data scientist with the ability to build, train, and deploy ML models quickly.", domain: "Machine Learning Fundamentals" },
    { id: "2", certId: "aws-mls", question: "Which service provides pre-trained APIs for NLP tasks like sentiment analysis?", options: ["SageMaker", "Comprehend", "Rekognition", "Translate"], correctIndex: 1, explanation: "Amazon Comprehend is a natural language processing service that uses ML to find insights and relationships in text.", domain: "NLP" },
    { id: "3", certId: "aws-mls", question: "What is the purpose of Amazon Kinesis in ML workflows?", options: ["Data labeling", "Real-time data streaming", "Model hosting", "Feature engineering"], correctIndex: 1, explanation: "Amazon Kinesis enables real-time processing of streaming data, which can feed ML models for real-time inference.", domain: "Data Engineering" },
  ],
  "cka": [
    { id: "1", certId: "cka", question: "Which kubectl command creates a new pod from an image?", options: ["kubectl run", "kubectl create pod", "kubectl apply", "kubectl expose"], correctIndex: 0, explanation: "kubectl run creates a new pod running a specified image, e.g. 'kubectl run nginx --image=nginx'.", domain: "Cluster Architecture" },
    { id: "2", certId: "cka", question: "How do you view all pods across all namespaces?", options: ["kubectl get pods", "kubectl get pods -A", "kubectl get pods --all", "kubectl list pods"], correctIndex: 1, explanation: "The -A or --all-namespaces flag shows pods across all namespaces in the cluster.", domain: "Cluster Architecture" },
    { id: "3", certId: "cka", question: "Which component is responsible for scheduling pods onto nodes?", options: ["kubelet", "kube-scheduler", "etcd", "kube-proxy"], correctIndex: 1, explanation: "The kube-scheduler watches for newly created pods and selects a node for them to run on based on resource availability and constraints.", domain: "Scheduling" },
    { id: "4", certId: "cka", question: "What is the default namespace for system Kubernetes components?", options: ["default", "kube-system", "kube-public", "kube-node"], correctIndex: 1, explanation: "The kube-system namespace holds system components like kube-dns, kube-proxy, and the scheduler.", domain: "Cluster Architecture" },
    { id: "5", certId: "cka", question: "Which command shows resource usage of nodes?", options: ["kubectl top nodes", "kubectl get nodes", "kubectl describe nodes", "kubectl metrics nodes"], correctIndex: 0, explanation: "kubectl top nodes displays current CPU and memory usage for all nodes, requiring Metrics Server to be installed.", domain: "Logging/Monitoring" },
  ],
  "ckad": [
    { id: "1", certId: "ckad", question: "Which kubectl command creates a ConfigMap from a file?", options: ["kubectl create configmap", "kubectl apply -f", "kubectl expose", "kubectl label"], correctIndex: 0, explanation: "kubectl create configmap can create a ConfigMap from a file, directory, or literal values.", domain: "Configuration" },
    { id: "2", certId: "ckad", question: "What is the purpose of a liveness probe?", options: ["Check if pod is ready", "Restart unresponsive containers", "Scale deployments", "Expose services"], correctIndex: 1, explanation: "Liveness probes detect when a container is unhealthy and restart it automatically.", domain: "Pod Design" },
    { id: "3", certId: "ckad", question: "Which API resource is used to define a multi-container pod?", options: ["Deployment", "Pod", "ReplicaSet", "Job"], correctIndex: 1, explanation: "A Pod resource can contain multiple containers that share network and storage.", domain: "Pod Design" },
    { id: "4", certId: "ckad", question: "How do you create a persistent volume claim?", options: ["kubectl create pvc", "kubectl apply -f pvc.yaml", "kubectl expose", "kubectl get pv"], correctIndex: 1, explanation: "A PVC is typically created by applying a YAML manifest with kubectl apply -f.", domain: "State" },
  ],
  "cks": [
    { id: "1", certId: "cks", question: "Which Kubernetes feature restricts which nodes a pod can be scheduled on based on node labels?", options: ["Taints", "Node Selector", "Affinity", "All of the above"], correctIndex: 3, explanation: "Node Selector, Taints/Tolerations, and Affinity rules all control pod scheduling based on node properties.", domain: "Cluster Setup" },
    { id: "2", certId: "cks", question: "What is the purpose of Pod Security Standards?", options: ["Network policies", "Restrict pod privileges", "Encrypt secrets", "Scan images"], correctIndex: 1, explanation: "Pod Security Standards define three levels (privileged, baseline, restricted) to restrict pod privileges and reduce attack surface.", domain: "Cluster Hardening" },
    { id: "3", certId: "cks", question: "Which tool scans container images for vulnerabilities?", options: ["kube-bench", "Trivy", "kube-hunter", "Falco"], correctIndex: 1, explanation: "Trivy is a popular vulnerability scanner for containers and other artifacts.", domain: "System Hardening" },
  ],
  "aws-soa": [
    { id: "1", certId: "aws-soa", question: "Which AWS service is best for monitoring CloudWatch metrics and setting alarms?", options: ["CloudTrail", "CloudWatch", "Config", "Systems Manager"], correctIndex: 1, explanation: "Amazon CloudWatch provides monitoring for AWS resources and applications, including alarms and dashboards.", domain: "Monitoring and Reporting" },
    { id: "2", certId: "aws-soa", question: "How can you automate EC2 instance recovery after failure?", options: ["Auto Scaling", "CloudWatch alarm action", "Lambda function", "All of the above"], correctIndex: 3, explanation: "Auto Scaling groups, CloudWatch alarm actions, and Lambda functions can all be used for automated recovery.", domain: "High Availability" },
    { id: "3", certId: "aws-soa", question: "Which service provides a managed DNS for VPC?", options: ["Route 53", "CloudFront", "API Gateway", "ELB"], correctIndex: 0, explanation: "Amazon Route 53 provides DNS services, including for resources within a VPC.", domain: "Networking" },
  ],
  "aws-dop": [
    { id: "1", certId: "aws-dop", question: "Which AWS service supports blue/green deployments for EC2 instances?", options: ["CodeDeploy", "CodePipeline", "CodeBuild", "CloudFormation"], correctIndex: 0, explanation: "AWS CodeDeploy supports blue/green deployment patterns for EC2, Lambda, and ECS.", domain: "SDLC Automation" },
    { id: "2", certId: "aws-dop", question: "What is the purpose of AWS CloudFormation drift detection?", options: ["Cost tracking", "Detect manual changes", "Speed up deployments", "Encrypt stacks"], correctIndex: 1, explanation: "Drift detection identifies when stack resources have been changed outside of CloudFormation, helping maintain infrastructure as code integrity.", domain: "Configuration Management" },
    { id: "3", certId: "aws-dop", question: "Which service provides infrastructure compliance monitoring?", options: ["Config", "CloudTrail", "GuardDuty", "Inspector"], correctIndex: 0, explanation: "AWS Config continuously monitors and records your AWS resource configurations and evaluates them against desired configurations.", domain: "Policies and Standards Automation" },
  ],
};

export async function fetchCertifications(): Promise<Certification[]> {
  return Promise.resolve(certifications);
}

export async function fetchCertificationQuestions(certId: string): Promise<CertificationQuestion[]> {
  return Promise.resolve(certificationQuestions[certId] ?? []);
}