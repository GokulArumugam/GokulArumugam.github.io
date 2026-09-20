export type Experience = {
  id: string;
  company: string;
  title: string;
  location: string;
  start: `${number}-${number}`;
  end: `${number}-${number}` | null;
  dates: string;
  focus: string;
  outcomes: string[];
};

// Month precision matches the resume. The chart uses the first day of each month.
export const experience: Experience[] = [
  {
    id: "ttk-services",
    company: "TTK Services",
    title: "Data Analyst",
    location: "Bengaluru",
    start: "2020-11",
    end: "2022-11",
    dates: "Nov 2020 - Nov 2022",
    focus: "Making reporting reliable, from the query to the dashboard.",
    outcomes: [
      "Built KPI reporting with SQL Server and Power BI; reduced query latency by 20%.",
      "Automated validation to reduce manual checks by 60%.",
    ],
  },
  {
    id: "bare-international",
    company: "Bare International",
    title: "Analytical Engineer",
    location: "Fairfax, VA (Remote)",
    start: "2022-11",
    end: "2024-12",
    dates: "Nov 2022 - Dec 2024",
    focus: "From analytical models to real-time data products.",
    outcomes: [
      "Processed 1M+ events per four-hour window with Kafka, Redis, and MariaDB, supporting sub-second queries.",
      "Reduced Delta Lake query latency by approximately 45% for four analyst teams.",
      "Built a Neo4j/FastAPI catalog for 40+ datasets and implemented RBAC and row-level security for GDPR across 30 datasets.",
      "Automated loads for 15+ Domo reports through SQL Server, saving approximately five hours of manual maintenance per week.",
    ],
  },
  {
    id: "phonepe",
    company: "PhonePe",
    title: "Data Engineer",
    location: "Bengaluru",
    start: "2024-12",
    end: null,
    dates: "Dec 2024 - Present",
    focus: "Building the systems behind fresh, dependable data at scale.",
    outcomes: [
      "CDC platform moving 3 TB/day from 150+ MariaDB shards and 400+ tables, delivering sub-hour freshness to six teams.",
      "50+ PB cross-environment pipeline enabling archival and 50% less hot storage; automated recovery for 200+ Foxtrot streaming jobs.",
      "Critical batch runtime reduced from 60 to 35 minutes, saving 650+ executor-hours/day at peak load; separately, P99 latency reduced by 40% through Spark and Kafka tuning.",
      "On-call RAG across Slack, 500+ Confluence pages, and Grafana reduced inbound queries by 30%.",
    ],
  },
];

export const education = {
  degree: "Bachelor of Commerce",
  school: "Hindusthan College of Arts and Science",
  location: "Coimbatore",
};

export const certifications = [
  "Microsoft Certified: Azure Data Engineer Associate (DP-203)",
  "Microsoft Certified: Azure Data Fundamentals (DP-900)",
  "Google Data Engineering Professional Certificate (Coursera)",
  "Google Data Analytics Professional Certificate (Coursera)",
];
