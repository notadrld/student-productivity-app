# StudyFlow: Student Productivity & Academic Management App (Web Prototype)

An interactive web prototype of an educational productivity app that helps students manage class schedules, assignments, deadlines and study progress in one place.

![StudyFlow dashboard preview](preview.png)

## Features

- **Dashboard**: greeting, tasks due this week, overdue count, completed count, weekly study time, today's classes, upcoming deadlines and a weekly study goal bar.
- **Calendar**: monthly view (weeks start on Monday) showing weekly classes, deadlines and exams, with a detail panel for the selected day.
- **Task management**: add, edit, complete and delete tasks; filter by status and course; search; sort by due date or priority; overdue labels.
- **Focus timer**: 25-minute focus, 50-minute deep work and 5-minute break modes. Finished focus sessions are logged automatically, and time can also be logged manually.
- **Progress tracking**: study minutes for the last 7 days and progress per course against weekly goals, plus completed tasks per course.
- **Courses**: add courses with day, time, room and weekly study goal; remove courses.
- **Saved data**: everything is stored in the browser (localStorage). "Reset sample data" restores the demo content.

## Tech stack

- HTML, CSS and vanilla JavaScript
- Native `<dialog>` elements for forms
- No build step and no external libraries

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

## Possible next steps

- User accounts and cloud sync
- Reminders and notifications before deadlines
- Import class schedules from a campus portal
- Weekly report export (PDF)

## Author

Antonio Aderald Markus Hasugian
