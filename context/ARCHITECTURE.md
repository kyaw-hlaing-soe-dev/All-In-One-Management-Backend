# Architecture

The owner API and the planned grammY bot share one NestJS process. Both submit orders through Orders. PostgreSQL stores shop data and the notification outbox.
