export type Experience = {
  id: string;
  company: string;
  title: string;
  location: string;
  start: `${number}-${number}`;
  end: `${number}-${number}` | null;
  dates: string;
  summary: string;
  outcomes: string[];
};

// Newest first. Month precision matches the resume; the chart uses the first of the month.
export const experience: Experience[] = [
  {
    id: "phonepe",
    company: "PhonePe",
    title: "Data Engineer, Data Platform",
    location: "Bengaluru",
    start: "2024-12",
    end: null,
    dates: "Dec 2024 to now",
    summary: "CDC ingestion, streaming reliability, and now context and knowledge graphs so LLM agents can find their way around the warehouse.",
    outcomes: [],
  },
  {
    id: "bare-international",
    company: "Bare International",
    title: "Analytical Engineer",
    location: "Fairfax, VA (remote)",
    start: "2022-11",
    end: "2024-12",
    dates: "Nov 2022 to Dec 2024",
    summary: "Real-time events, a Delta Lake, and a catalog so people could find things without asking me.",
    outcomes: [
      "Real-time event processing with Kafka, Redis and MariaDB: 1M+ events per 4-hour window, sub-second queries, feeding the product leadership dashboard.",
      "Built the Delta Lake (materialized views, partitioning) and cut query latency by about 45% for 4 analyst teams.",
      "Graph-based data catalog on Neo4j and FastAPI, with automated metadata collection and lineage across 40+ datasets.",
      "Row-level security, Azure RBAC and audit trails for GDPR across 30 datasets.",
      "Moved 15+ business reports off manual CSV download and re-upload and onto scheduled loads into Domo. That gave back about 5 hours a week.",
    ],
  },
  {
    id: "ttk-services",
    company: "TTK Services",
    title: "Data Analyst",
    location: "Bengaluru",
    start: "2020-11",
    end: "2022-11",
    dates: "Nov 2020 to Nov 2022",
    summary: "SQL Server, Power BI, and a lot of DAX.",
    outcomes: [
      "KPI reporting on SQL Server and Power BI, with schema and query tuning that took 20% off query latency.",
      "Stored procedures and scheduled jobs for validation and anomaly detection, which removed 60% of the manual checks.",
    ],
  },
];

export const education = {
  degree: "Bachelor of Commerce",
  school: "Hindusthan College of Arts and Science, Coimbatore",
};

export const certifications = [
  {
    name: "Azure Data Engineer Associate (DP-203)",
    issuer: "Microsoft",
    url: "https://learn.microsoft.com/en-gb/users/gokula-1361/credentials/c1417fd1ca769f6e",
  },
  {
    name: "Azure Data Fundamentals (DP-900)",
    issuer: "Microsoft",
    url: "https://learn.microsoft.com/en-gb/users/gokula-1290/credentials/57771249c0d36653",
  },
  {
    name: "Data Engineering Professional Certificate",
    issuer: "Google",
    url: "https://www.coursera.org/account/accomplishments/professional-cert/C445FFS3DG8W",
  },
  {
    name: "Data Analytics Professional Certificate",
    issuer: "Google",
    url: "https://www.coursera.org/account/accomplishments/professional-cert/BB7YMMW328VX",
  },
];
