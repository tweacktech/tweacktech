import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/services/prisma.service';
import {
  IDE_LIMITS,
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
    const projects = await this.prisma.ideProject.findMany({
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
    });
    return {
      projects: projects.map((project) => this.summary(project)),
      limits: IDE_LIMITS,
    };
  }

  async get(userId: string, id: string) {
    const project = await this.prisma.ideProject.findFirst({
      where: { id, userId },
    });
    if (!project) throw new NotFoundException('Project not found.');
    return project;
  }

  async create(userId: string, input: ProjectInput) {
    const count = await this.prisma.ideProject.count({ where: { userId } });
    if (count >= IDE_LIMITS.projects) {
      throw new BadRequestException(
        `You can keep up to ${IDE_LIMITS.projects} projects. Delete one to make room.`,
      );
    }
    const name = validateProjectName(input.name);
    const template = validateTemplate(input.template);
    const { nodes, fileCount, byteSize } = validateNodes(input.nodes);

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
      select: { id: true, name: true, template: true },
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
