# Intern Duty Scheduler 🩺

An advanced, web-based application for generating, managing, and viewing complex rotational duty schedules for medical interns. This tool provides a powerful admin interface for creating and manually adjusting schedules with a drag-and-drop interface, and a public-facing portal for easy searching.

-----

## **Features**

  * **Automated Schedule Generation**: Creates complex, multi-department rotational schedules based on predefined templates (e.g., Nepali, Indian, SAARC curriculums).
  * **Regional Four-Group Workflow**: Loads active students from the CMS by region, balances them into Groups A–D, and allows drag-and-drop changes before generation.
  * **Permanent Regional Lock**: A region can be saved once. Group membership and duties are stored in an immutable schedule batch and repeat saves are rejected by the server.
  * **Interactive Admin Grid**: Admins can manually adjust the generated schedule with an intuitive drag-and-drop interface.
      * Move interns between different dates and subunits.
      * Add interns to a specific duty cell from a master list.
      * Remove interns from any duty with a single click.
  * **Database Persistence**: Schedules can be saved to a database using Prisma ORM, preventing data loss and enabling permanent records. The save logic is idempotent, preventing duplicate entries.
  * **Public Search Portal**: A clean, user-friendly homepage where anyone can search the saved schedules.
      * **Search by Intern**: View the complete duty roster for a specific intern across all departments.
      * **Search by Department**: See all scheduled duties for an entire department.
  * **Autocomplete Suggestions**: The search functionality is enhanced with real-time suggestions fetched from the database, making it faster to find interns and departments.
  * **Excel Export**: Download any generated or edited schedule as a multi-sheet `.xlsx` file, with each department on its own sheet.
  * **Secure CMS Accounts**: Administrator-created student accounts with temporary passwords, forced password changes, secure sessions, and role-protected areas.
  * **Student Profiles**: Registration number, region, batch, curriculum, phone, internship dates, rotation timeline, and account controls.
  * **Daily Department Rosters**: Select a department and date to see every posted intern and record bulk attendance.
  * **Attendance Progress**: Present, absent, late, half-day, leave, makeup, missed-day, and remaining-day summaries.
  * **Leave Workflow**: Students submit leave requests; administrators approve or reject them and approved dates flow into attendance.
  * **CMS Overview**: Today’s postings, attendance gaps, pending requests, department totals, and students grouped by region.

-----

## **Technology Stack**

  * **Framework**: [Next.js](https://nextjs.org/) (App Router)
  * **Language**: [TypeScript](https://www.typescriptlang.org/)
  * **Styling**: [Tailwind CSS](https://tailwindcss.com/)
  * **Database ORM**: [Prisma](https://www.prisma.io/)
  * **Database**: PostgreSQL (Supabase-compatible)
  * **Drag & Drop**: [dnd-kit](https://dndkit.com/)
  * **Excel Generation**: [SheetJS (xlsx)](https://sheetjs.com/)

-----

## **Project Structure**

The project is organized into public and admin sections for clear separation of concerns.

```
/
├── app/
│   ├── (public)/                 # Public-facing pages
│   │   ├── components/
│   │   │   └── PublicScheduleSearch.tsx
│   │   └── page.tsx              # The main homepage (Search)
│   ├── admin/                    # Admin-only pages
│   │   ├── components/           # Admin-specific components
│   │   └── page.tsx              # Admin dashboard (Generator)
│   ├── api/                      # API routes for saving and searching
│   └── lib/                      # Core logic, data, and utilities
├── prisma/
│   ├── schema.prisma             # Database schema definition
│   └── migrations/               # Database migration history
└── README.md
```

-----

## **Getting Started**

Follow these steps to get the project running on your local machine.

### **1. Prerequisites**

  * [Node.js](https://nodejs.org/en/) (v18.0 or later)
  * npm or yarn

### **2. Installation**

First, clone the repository and navigate into the project directory.

```bash
git clone <your-repository-url>
cd intern-scheduler
```

Next, install the project dependencies.

```bash
npm install
```

### **3. Supabase Database Setup**

1. Create a Supabase project and copy `.env.example` to `.env`.
2. Set `DATABASE_URL` to the Supabase transaction pooler URL (normally port 6543).
3. Set `DIRECT_URL` to the direct Supabase PostgreSQL URL (normally port 5432).
4. Create the tables and generate Prisma Client:

    ```bash
    npx prisma db push
    npx prisma generate
    ```

The old migration folders were created for SQLite. For a new Supabase database, use `prisma db push` as shown above instead of deploying those legacy migrations.

### **4. Running the Application**

Start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:3000`.

  * **Public Search Page**: Navigate to `http://localhost:3000/`
  * **Admin Generator Page**: Navigate to `http://localhost:3000/admin`

### **5. First Login**

1. Open `http://localhost:3000/setup` once and create the first administrator.
2. Sign in and open **Admin → Students**.
3. Add a student using their name, email, unique registration number, and region.
4. Copy the generated temporary password and give it to the student.
5. The student signs in at `/login` and must choose a new password before seeing `/student`.

Authentication, student creation, and password changes use Next.js Server Actions. Login sessions are stored in PostgreSQL using secure HTTP-only cookies. Student directory/profile queries use tagged Next.js caching and are invalidated after student changes.

### **CMS Pages**

* `/admin/dashboard` — today’s operational overview
* `/admin/students` — create and browse student accounts
* `/admin/students/[id]` — profile, schedule, attendance, leave, password reset, and account status
* `/admin/departments` — departments and date-based rosters
* `/admin/leaves` — pending leave approvals
* `/student` — the signed-in student’s schedule and progress
* `/student/leave` — leave request and history
