import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { NotFoundError, ValidationError } from "@/lib/http/errors";
import { formatCalendarDate, parseCalendarDate } from "@/lib/utils/date";
import {
  calculateGoalPercentage,
  toDecimal,
  toMoneyString,
} from "@/lib/utils/money";
import type { GoalContributionDto, GoalDto } from "@/types/api";

function mapGoalDto(goal: {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  targetAmount: Prisma.Decimal;
  currentAmount: Prisma.Decimal;
  targetDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): GoalDto {
  const remaining = Prisma.Decimal.max(
    new Prisma.Decimal(0),
    goal.targetAmount.minus(goal.currentAmount)
  );
  return {
    id: goal.id,
    name: goal.name,
    icon: goal.icon,
    color: goal.color,
    targetAmount: toMoneyString(goal.targetAmount),
    currentAmount: toMoneyString(goal.currentAmount),
    remainingAmount: toMoneyString(remaining),
    percentage: calculateGoalPercentage(goal.currentAmount, goal.targetAmount),
    targetDate: goal.targetDate ? formatCalendarDate(goal.targetDate) : null,
    createdAt: goal.createdAt.toISOString(),
    updatedAt: goal.updatedAt.toISOString(),
  };
}

export async function listGoals(userId: string): Promise<GoalDto[]> {
  const goals = await prisma.savingsGoal.findMany({
    where: { userId },
    orderBy: [{ createdAt: "asc" }],
  });
  return goals.map(mapGoalDto);
}

export async function getGoalById(userId: string, id: string): Promise<GoalDto> {
  const goal = await prisma.savingsGoal.findFirst({
    where: { id, userId },
  });
  if (!goal) {
    throw new NotFoundError("Savings goal not found.");
  }
  return mapGoalDto(goal);
}

export async function createGoal(
  userId: string,
  input: {
    name: string;
    icon?: string | null;
    color?: string | null;
    targetAmount: string;
    currentAmount: string;
    targetDate?: string | null;
  }
): Promise<GoalDto> {
  const targetDec = toDecimal(input.targetAmount);
  const currentDec = toDecimal(input.currentAmount);

  if (currentDec.gt(targetDec)) {
    throw new ValidationError(
      "Current saved amount cannot exceed the target amount.",
      {
        fields: {
          currentAmount: ["Current amount cannot be greater than target amount."],
        },
      }
    );
  }

  const created = await prisma.savingsGoal.create({
    data: {
      userId,
      name: input.name.trim(),
      icon: input.icon ?? "target",
      color: input.color ?? "#6366F1",
      targetAmount: targetDec,
      currentAmount: currentDec,
      targetDate: input.targetDate ? parseCalendarDate(input.targetDate) : null,
    },
  });

  return mapGoalDto(created);
}

export async function updateGoal(
  userId: string,
  id: string,
  input: {
    name?: string;
    icon?: string | null;
    color?: string | null;
    targetAmount?: string;
    currentAmount?: string;
    targetDate?: string | null;
  }
): Promise<GoalDto> {
  const existing = await prisma.savingsGoal.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    throw new NotFoundError("Savings goal not found.");
  }

  const nextTarget =
    input.targetAmount !== undefined
      ? toDecimal(input.targetAmount)
      : existing.targetAmount;
  const nextCurrent =
    input.currentAmount !== undefined
      ? toDecimal(input.currentAmount)
      : existing.currentAmount;

  if (nextCurrent.gt(nextTarget)) {
    throw new ValidationError(
      "Current saved amount cannot exceed the target amount.",
      {
        fields: {
          currentAmount: ["Current amount cannot be greater than target amount."],
        },
      }
    );
  }

  const updated = await prisma.savingsGoal.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.icon !== undefined ? { icon: input.icon } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
      ...(input.targetAmount !== undefined ? { targetAmount: nextTarget } : {}),
      ...(input.currentAmount !== undefined
        ? { currentAmount: nextCurrent }
        : {}),
      ...(input.targetDate !== undefined
        ? {
            targetDate: input.targetDate
              ? parseCalendarDate(input.targetDate)
              : null,
          }
        : {}),
    },
  });

  return mapGoalDto(updated);
}

export async function deleteGoal(userId: string, id: string) {
  const existing = await prisma.savingsGoal.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new NotFoundError("Savings goal not found.");
  }
  await prisma.savingsGoal.delete({ where: { id } });
  return { deleted: true, id };
}

export async function listGoalContributions(
  userId: string,
  goalId: string
): Promise<GoalContributionDto[]> {
  const goal = await prisma.savingsGoal.findFirst({
    where: { id: goalId, userId },
    select: { id: true },
  });
  if (!goal) {
    throw new NotFoundError("Savings goal not found.");
  }

  const contributions = await prisma.goalContribution.findMany({
    where: { goalId, userId },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });

  return contributions.map((c) => ({
    id: c.id,
    goalId: c.goalId,
    amount: toMoneyString(c.amount),
    date: formatCalendarDate(c.date),
    note: c.note,
    createdAt: c.createdAt.toISOString(),
  }));
}

export async function addGoalContribution(
  userId: string,
  goalId: string,
  input: {
    amount: string;
    date: string;
    note?: string | null;
  }
): Promise<{ goal: GoalDto; contribution: GoalContributionDto }> {
  const amountDec = toDecimal(input.amount);

  return prisma.$transaction(async (tx) => {
    const goal = await tx.savingsGoal.findFirst({
      where: { id: goalId, userId },
    });

    if (!goal) {
      throw new NotFoundError("Savings goal not found.");
    }

    const nextCurrent = goal.currentAmount.plus(amountDec);
    if (nextCurrent.gt(goal.targetAmount)) {
      throw new ValidationError(
        "This contribution would exceed the goal target amount.",
        {
          fields: {
            amount: [
              `Maximum remaining contribution is ${toMoneyString(
                goal.targetAmount.minus(goal.currentAmount)
              )}.`,
            ],
          },
        }
      );
    }

    const contribution = await tx.goalContribution.create({
      data: {
        goalId,
        userId,
        amount: amountDec,
        date: parseCalendarDate(input.date),
        note: input.note?.trim() || null,
      },
    });

    const updatedGoal = await tx.savingsGoal.update({
      where: { id: goalId },
      data: { currentAmount: nextCurrent },
    });

    return {
      goal: mapGoalDto(updatedGoal),
      contribution: {
        id: contribution.id,
        goalId: contribution.goalId,
        amount: toMoneyString(contribution.amount),
        date: formatCalendarDate(contribution.date),
        note: contribution.note,
        createdAt: contribution.createdAt.toISOString(),
      },
    };
  });
}

export async function deleteGoalContribution(
  userId: string,
  goalId: string,
  contributionId: string
): Promise<{ goal: GoalDto; deleted: true }> {
  return prisma.$transaction(async (tx) => {
    const contribution = await tx.goalContribution.findFirst({
      where: { id: contributionId, goalId, userId },
    });

    if (!contribution) {
      throw new NotFoundError("Goal contribution not found.");
    }

    const goal = await tx.savingsGoal.findFirst({
      where: { id: goalId, userId },
    });

    if (!goal) {
      throw new NotFoundError("Savings goal not found.");
    }

    const nextCurrent = Prisma.Decimal.max(
      new Prisma.Decimal(0),
      goal.currentAmount.minus(contribution.amount)
    );

    await tx.goalContribution.delete({ where: { id: contribution.id } });

    const updatedGoal = await tx.savingsGoal.update({
      where: { id: goal.id },
      data: { currentAmount: nextCurrent },
    });

    return {
      goal: mapGoalDto(updatedGoal),
      deleted: true,
    };
  });
}
