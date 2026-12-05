import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/services/prisma.service';
import {
  IDE_LIMITS,
  projectLimitFor,
  validateNodes,
  validateProjectName,
  validateTemplate,
} from './ide.validation';

export interface ProjectInput {
  name?: unknown;
  template?: unknown;
  nodes?: unknown;
}

@Injectable()
export class IdeService {
  constructor(private readonly prisma: PrismaService) {}

  private summary(project: {
    id: string;
    name: string;
    template: string;
    fileCount: number;
    byteSize: number;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: project.id,
      name: project.name,
      template: project.template,
      fileCount: project.fileCount,
      byteSize: project.byteSize,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    };
  }

  async list(userId: string) {
    const [projects, aggregate] = await Promise.all([
      this.prisma.ideProject.findMany({
        where: { userId },
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          name: true,
          template: true,
          fileCount: true,
          byteSize: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.ideProject.aggregate({
        where: { userId },
        _sum: { byteSize: true },
      }),
    ]);
    const usedBytes = aggregate._sum.byteSize || 0;
    return {
      projects: projects.map((project) => this.summary(project)),
      limits: {
        ...IDE_LIMITS,
        projects: projectLimitFor(usedBytes),
        usedBytes,
        remainingBytes: Math.max(0, IDE_LIMITS.quotaBytes - usedBytes),
      },
    };
  }

  private async usage(userId: string) {
    const [count, aggregate] = await Promise.all([
      this.prisma.ideProject.count({ where: { userId } }),
      this.prisma.ideProject.aggregate({
        where: { userId },
        _sum: { byteSize: true },
      }),
    ]);
    return { count, usedBytes: aggregate._sum.byteSize || 0 };
  }

  async get(userId: string, id: string) {
    const project = await this.prisma.ideProject.findFirst({
      where: { id, userId },
    });
    if (!project) throw new NotFoundException('Project not found.');
    return project;
  }

  async create(userId: string, input: ProjectInput) {
    const name = validateProjectName(input.name);
    const template = validateTemplate(input.template);
    const { nodes, fileCount, byteSize } = validateNodes(input.nodes);

    const { count, usedBytes } = await this.usage(userId);
    const limit = projectLimitFor(usedBytes);
    if (count >= limit) {
      throw new BadRequestException(
        `You can keep up to ${limit} projects${limit < IDE_LIMITS.projects ? ' at your current storage size' : ''}. Delete one to make room.`,
      );
    }
    if (usedBytes + byteSize > IDE_LIMITS.quotaBytes) {
      throw new BadRequestException(
        'This project would take you over your 1 GB storage allowance. Delete a project or remove large files.',
      );
    }

    const project = await this.prisma.ideProject.create({
      data: {
        userId,
        name,
        template,
        nodes: nodes as unknown as Prisma.InputJsonValue,
        fileCount,
        byteSize,
      },
    });
    return project;
  }

  async update(userId: string, id: string, input: ProjectInput) {
    const current = await this.prisma.ideProject.findFirst({
      where: { id, userId },
      select: { id: true, name: true, template: true, byteSize: true },
    });
    if (!current) throw new NotFoundException('Project not found.');

    const data: Prisma.IdeProjectUpdateInput = {};
    if (input.name !== undefined) {
      data.name = validateProjectName(input.name);
    }
    if (input.template !== undefined) {
      data.template = validateTemplate(input.template);
    }
    if (input.nodes !== undefined) {
      const { nodes, fileCount, byteSize } = validateNodes(input.nodes);
      const { usedBytes } = await this.usage(userId);
      const withoutThis = Math.max(0, usedBytes - current.byteSize);
      if (withoutThis + byteSize > IDE_LIMITS.quotaBytes) {
        throw new BadRequestException(
          'This save would take you over your 1 GB storage allowance. Remove large files or split the project.',
        );
      }
      data.nodes = nodes as unknown as Prisma.InputJsonValue;
      data.fileCount = fileCount;
      data.byteSize = byteSize;
    }
    if (!Object.keys(data).length) {
      return this.get(userId, id);
    }

    return this.prisma.ideProject.update({ where: { id }, data });
  }

  async remove(userId: string, id: string) {
    const project = await this.prisma.ideProject.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!project) throw new NotFoundException('Project not found.');
    await this.prisma.ideProject.delete({ where: { id } });
    return { id, removed: true };
  }
}
