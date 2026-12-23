-- Profissional: ativo/inativo e dias da semana sem atendimento
ALTER TABLE "Employee" ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "offWeekdays" INTEGER[] DEFAULT ARRAY[]::INTEGER[];

-- Folgas em dias específicos (yyyy-MM-dd no fuso America/Sao_Paulo)
CREATE TABLE "EmployeeTimeOff" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmployeeTimeOff_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EmployeeTimeOff_employeeId_date_key" ON "EmployeeTimeOff"("employeeId", "date");

ALTER TABLE "EmployeeTimeOff" ADD CONSTRAINT "EmployeeTimeOff_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
