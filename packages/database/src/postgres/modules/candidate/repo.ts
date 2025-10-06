import { eq, and, or, desc, asc, count, gt, ilike, inArray, sql } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import type { Logger } from '@arunify/logger';
import { BaseRepository } from '../../../shared/repo-base';
import {
  candidates,
  candidateEducation,
  candidateExperience,
  candidateProjects,
  candidateReferences
} from './schema';
import {
  Candidate,
  CandidateUpdate,
  CandidateEducation,
  NewCandidateEducation,
  CandidateExperience,
  NewCandidateExperience,
  CandidateProject,
  NewCandidateProject,
  CandidateReference,
  NewCandidateReference,
  CandidateProfile,
  CandidateSearchFilters,
  CandidateCreateData,
  CandidateStats,
  CandidateExperienceLevel
} from './types';

export class CandidateRepository extends BaseRepository {
  constructor(private db: PostgresJsDatabase, logger?: Logger) {
    super(logger);
  }

  // Candidate operations
  async createCandidate(candidateData: CandidateCreateData): Promise<Candidate> {
    const startTime = this.startTimer();

    try {
      const [candidate] = await this.db.insert(candidates).values({
        email: candidateData.email,
        firstName: candidateData.firstName ?? null,
        lastName: candidateData.lastName ?? null,
        phoneNumber: candidateData.phoneNumber ?? null,
        currentTitle: candidateData.currentTitle ?? null,
        currentCompany: candidateData.currentCompany ?? null,
        experienceLevel: candidateData.experienceLevel ?? null,
        totalExperience: candidateData.totalExperience?.toString() ?? null,
        skills: candidateData.skills ?? null,
        resumeUrl: candidateData.resumeUrl ?? null,
        portfolioUrl: candidateData.portfolioUrl ?? null,
        linkedinUrl: candidateData.linkedinUrl ?? null,
        githubUrl: candidateData.githubUrl ?? null,
        jobPreferences: candidateData.jobPreferences ?? null,
        salaryExpectations: candidateData.salaryExpectations ?? null,
        availability: candidateData.availability ?? null,
        consentForDataProcessing: candidateData.consentForDataProcessing,
        consentForMarketing: candidateData.consentForMarketing || false,
        lastActiveAt: new Date(),
      }).returning();

      this.logOperation('INSERT', 'candidates', startTime, { candidateId: candidate.id });
      this.logger.business('candidate_created', 'candidate', candidate.id, {
        email: candidate.email,
        experienceLevel: candidate.experienceLevel
      });

      return candidate;
    } catch (error) {
      this.logError('INSERT', 'candidates', error, { email: candidateData.email });
      throw error;
    }
  }

  async findCandidateById(id: string): Promise<Candidate | null> {
    const startTime = this.startTimer();

    try {
      const [candidate] = await this.db
        .select()
        .from(candidates)
        .where(eq(candidates.id, id))
        .limit(1);

      this.logOperation('SELECT', 'candidates', startTime, { candidateId: id, found: !!candidate });
      return candidate || null;
    } catch (error) {
      this.logError('SELECT', 'candidates', error, { candidateId: id });
      throw error;
    }
  }

  async findCandidateByEmail(email: string): Promise<Candidate | null> {
    const startTime = this.startTimer();

    try {
      const [candidate] = await this.db
        .select()
        .from(candidates)
        .where(eq(candidates.email, email))
        .limit(1);

      this.logOperation('SELECT', 'candidates', startTime, { email, found: !!candidate });
      return candidate || null;
    } catch (error) {
      this.logError('SELECT', 'candidates', error, { email });
      throw error;
    }
  }

  async updateCandidate(id: string, candidateData: CandidateUpdate): Promise<Candidate | null> {
    const startTime = this.startTimer();

    try {
      const [candidate] = await this.db
        .update(candidates)
        .set({ ...candidateData, updatedAt: new Date() })
        .where(eq(candidates.id, id))
        .returning();

      this.logOperation('UPDATE', 'candidates', startTime, { candidateId: id, updated: !!candidate });

      if (candidate) {
        this.logger.business('candidate_updated', 'candidate', id, {
          changedFields: Object.keys(candidateData)
        });
      }

      return candidate || null;
    } catch (error) {
      this.logError('UPDATE', 'candidates', error, { candidateId: id });
      throw error;
    }
  }

  async updateCandidateLastActive(id: string): Promise<void> {
    const startTime = this.startTimer();

    try {
      await this.db
        .update(candidates)
        .set({ lastActiveAt: new Date(), updatedAt: new Date() })
        .where(eq(candidates.id, id));

      this.logOperation('UPDATE', 'candidates', startTime, { candidateId: id, action: 'last_active' });
    } catch (error) {
      this.logError('UPDATE', 'candidates', error, { candidateId: id, action: 'last_active' });
      throw error;
    }
  }

  async searchCandidates(
    filters: CandidateSearchFilters,
    limit = 50,
    offset = 0
  ): Promise<Candidate[]> {
    const startTime = this.startTimer();

    try {
      // Apply filters
      const conditions = [eq(candidates.status, 'active')];

      if (filters.skills && filters.skills.length > 0) {
        // JSON search for skills
        conditions.push(
          sql`${candidates.skills} @> ${JSON.stringify(filters.skills.map(skill => ({ name: skill })))}`
        );
      }

      if (filters.experienceLevel && filters.experienceLevel.length > 0) {
        conditions.push(
          inArray(
            candidates.experienceLevel,
            filters.experienceLevel.filter(
              (level): level is CandidateExperienceLevel =>
                Object.values(CandidateExperienceLevel).includes(level as CandidateExperienceLevel)
            )
          )
        );
      }

      if (filters.keywords) {
        const keyword = `%${filters.keywords}%`;
        const keywordCondition = or(
          ilike(candidates.firstName, keyword),
          ilike(candidates.lastName, keyword),
          ilike(candidates.currentTitle, keyword),
          ilike(candidates.currentCompany, keyword)
        );
      }

      if (filters.keywords) {
        const keyword = `%${filters.keywords}%`;
        const keywordCondition = or(
          ilike(candidates.firstName, keyword),
          ilike(candidates.lastName, keyword),
          ilike(candidates.currentTitle, keyword),
          ilike(candidates.currentCompany, keyword)
        );
        if (keywordCondition) {
          conditions.push(keywordCondition);
        }
      }

      if (filters.location && filters.location.length > 0) {
        // Search in jobPreferences for location preferences
        conditions.push(
          sql`${candidates.jobPreferences}->>'locations' ?| array[${filters.location.join(',')}]`
        );
      }

      if (filters.salaryRange) {
        const { min, max, currency } = filters.salaryRange;
        conditions.push(
          sql`(${candidates.salaryExpectations}->>'currency' = ${currency} AND 
               (${candidates.salaryExpectations}->>'minSalary')::numeric <= ${max} AND
               (${candidates.salaryExpectations}->>'maxSalary')::numeric >= ${min})`
        );
      }

      if (filters.availability) {
        conditions.push(
          sql`${candidates.availability} IS NOT NULL`
        );
      }

      if (filters.jobTypes && filters.jobTypes.length > 0) {
        conditions.push(
          sql`${candidates.jobPreferences}->>'jobTypes' ?| array[${filters.jobTypes.join(',')}]`
        );
      }

      if (filters.workModes && filters.workModes.length > 0) {
        conditions.push(
          sql`${candidates.jobPreferences}->>'workModes' ?| array[${filters.workModes.join(',')}]`
        );
      }

      const result = await this.db
        .select()
        .from(candidates)
        .where(and(...conditions))
        .orderBy(desc(candidates.lastActiveAt))
        .limit(limit)
        .offset(offset);

      this.logOperation('SELECT', 'candidates', startTime, {
        filtersApplied: Object.keys(filters).length,
        resultCount: result.length,
        limit,
        offset
      });

      return result;
    } catch (error) {
      this.logError('SELECT', 'candidates', error, { filters, limit, offset });
      throw error;
    }
  }

  async getCandidateProfile(id: string): Promise<CandidateProfile | null> {
    const startTime = this.startTimer();

    try {
      const candidate = await this.findCandidateById(id);
      if (!candidate) return null;

      const profile: CandidateProfile = {
        id: candidate.id,
        email: candidate.email,
        firstName: candidate.firstName,
        lastName: candidate.lastName,
        phoneNumber: candidate.phoneNumber,
        currentTitle: candidate.currentTitle,
        currentCompany: candidate.currentCompany,
        experienceLevel: candidate.experienceLevel as CandidateExperienceLevel,
        totalExperience: candidate.totalExperience,
        resumeUrl: candidate.resumeUrl,
        portfolioUrl: candidate.portfolioUrl,
        linkedinUrl: candidate.linkedinUrl,
        status: candidate.status ?? 'inactive',
        skills: candidate.skills as any[] || [],
        jobPreferences: candidate.jobPreferences as any,
        createdAt: candidate.createdAt,
        updatedAt: candidate.updatedAt,
      };

      this.logOperation('SELECT', 'candidates', startTime, { candidateId: id, action: 'profile' });
      return profile;
    } catch (error) {
      this.logError('SELECT', 'candidates', error, { candidateId: id, action: 'profile' });
      throw error;
    }
  }

  // Education operations
  async addEducation(educationData: NewCandidateEducation): Promise<CandidateEducation> {
    const startTime = this.startTimer();

    try {
      const [education] = await this.db.insert(candidateEducation).values(educationData).returning();

      this.logOperation('INSERT', 'candidate_education', startTime, {
        candidateId: educationData.candidateId,
        institution: educationData.institution
      });

      this.logger.business('candidate_education_added', 'candidate_education', education.id, {
        candidateId: educationData.candidateId,
        institution: educationData.institution,
        degree: educationData.degree
      });

      return education;
    } catch (error) {
      this.logError('INSERT', 'candidate_education', error, { candidateId: educationData.candidateId });
      throw error;
    }
  }

  async getCandidateEducation(candidateId: string): Promise<CandidateEducation[]> {
    const startTime = this.startTimer();

    try {
      const education = await this.db
        .select()
        .from(candidateEducation)
        .where(eq(candidateEducation.candidateId, candidateId))
        .orderBy(desc(candidateEducation.startDate));

      this.logOperation('SELECT', 'candidate_education', startTime, {
        candidateId,
        resultCount: education.length
      });

      return education;
    } catch (error) {
      this.logError('SELECT', 'candidate_education', error, { candidateId });
      throw error;
    }
  }

  async updateEducation(id: string, educationData: Partial<NewCandidateEducation>): Promise<CandidateEducation | null> {
    const startTime = this.startTimer();

    try {
      const [education] = await this.db
        .update(candidateEducation)
        .set({ ...educationData, updatedAt: new Date() })
        .where(eq(candidateEducation.id, id))
        .returning();

      this.logOperation('UPDATE', 'candidate_education', startTime, {
        educationId: id,
        updated: !!education
      });

      if (education) {
        this.logger.business('candidate_education_updated', 'candidate_education', id, {
          changedFields: Object.keys(educationData)
        });
      }

      return education || null;
    } catch (error) {
      this.logError('UPDATE', 'candidate_education', error, { educationId: id });
      throw error;
    }
  }

  async deleteEducation(id: string): Promise<void> {
    const startTime = this.startTimer();

    try {
      await this.db.delete(candidateEducation).where(eq(candidateEducation.id, id));

      this.logOperation('DELETE', 'candidate_education', startTime, { educationId: id });
      this.logger.business('candidate_education_deleted', 'candidate_education', id);
    } catch (error) {
      this.logError('DELETE', 'candidate_education', error, { educationId: id });
      throw error;
    }
  }

  // Experience operations
  async addExperience(experienceData: NewCandidateExperience): Promise<CandidateExperience> {
    const startTime = this.startTimer();

    try {
      const [experience] = await this.db.insert(candidateExperience).values(experienceData).returning();

      this.logOperation('INSERT', 'candidate_experience', startTime, {
        candidateId: experienceData.candidateId,
        company: experienceData.company,
        title: experienceData.title
      });

      this.logger.business('candidate_experience_added', 'candidate_experience', experience.id, {
        candidateId: experienceData.candidateId,
        company: experienceData.company,
        title: experienceData.title
      });

      return experience;
    } catch (error) {
      this.logError('INSERT', 'candidate_experience', error, { candidateId: experienceData.candidateId });
      throw error;
    }
  }

  async getCandidateExperience(candidateId: string): Promise<CandidateExperience[]> {
    const startTime = this.startTimer();

    try {
      const experience = await this.db
        .select()
        .from(candidateExperience)
        .where(eq(candidateExperience.candidateId, candidateId))
        .orderBy(desc(candidateExperience.startDate));

      this.logOperation('SELECT', 'candidate_experience', startTime, {
        candidateId,
        resultCount: experience.length
      });

      return experience;
    } catch (error) {
      this.logError('SELECT', 'candidate_experience', error, { candidateId });
      throw error;
    }
  }

  async updateExperience(id: string, experienceData: Partial<NewCandidateExperience>): Promise<CandidateExperience | null> {
    const startTime = this.startTimer();

    try {
      const [experience] = await this.db
        .update(candidateExperience)
        .set({ ...experienceData, updatedAt: new Date() })
        .where(eq(candidateExperience.id, id))
        .returning();

      this.logOperation('UPDATE', 'candidate_experience', startTime, {
        experienceId: id,
        updated: !!experience
      });

      if (experience) {
        this.logger.business('candidate_experience_updated', 'candidate_experience', id, {
          changedFields: Object.keys(experienceData)
        });
      }

      return experience || null;
    } catch (error) {
      this.logError('UPDATE', 'candidate_experience', error, { experienceId: id });
      throw error;
    }
  }

  async deleteExperience(id: string): Promise<void> {
    const startTime = this.startTimer();

    try {
      await this.db.delete(candidateExperience).where(eq(candidateExperience.id, id));

      this.logOperation('DELETE', 'candidate_experience', startTime, { experienceId: id });
      this.logger.business('candidate_experience_deleted', 'candidate_experience', id);
    } catch (error) {
      this.logError('DELETE', 'candidate_experience', error, { experienceId: id });
      throw error;
    }
  }

  // Project operations
  async addProject(projectData: NewCandidateProject): Promise<CandidateProject> {
    const startTime = this.startTimer();

    try {
      const [project] = await this.db.insert(candidateProjects).values(projectData).returning();

      this.logOperation('INSERT', 'candidate_projects', startTime, {
        candidateId: projectData.candidateId,
        projectName: projectData.name
      });

      this.logger.business('candidate_project_added', 'candidate_project', project.id, {
        candidateId: projectData.candidateId,
        projectName: projectData.name,
        isFeatured: projectData.isFeatured
      });

      return project;
    } catch (error) {
      this.logError('INSERT', 'candidate_projects', error, { candidateId: projectData.candidateId });
      throw error;
    }
  }

  async getCandidateProjects(candidateId: string): Promise<CandidateProject[]> {
    const startTime = this.startTimer();

    try {
      const projects = await this.db
        .select()
        .from(candidateProjects)
        .where(eq(candidateProjects.candidateId, candidateId))
        .orderBy(desc(candidateProjects.isFeatured), desc(candidateProjects.createdAt));

      this.logOperation('SELECT', 'candidate_projects', startTime, {
        candidateId,
        resultCount: projects.length
      });

      return projects;
    } catch (error) {
      this.logError('SELECT', 'candidate_projects', error, { candidateId });
      throw error;
    }
  }

  async updateProject(id: string, projectData: Partial<NewCandidateProject>): Promise<CandidateProject | null> {
    const startTime = this.startTimer();

    try {
      const [project] = await this.db
        .update(candidateProjects)
        .set({ ...projectData, updatedAt: new Date() })
        .where(eq(candidateProjects.id, id))
        .returning();

      this.logOperation('UPDATE', 'candidate_projects', startTime, {
        projectId: id,
        updated: !!project
      });

      if (project) {
        this.logger.business('candidate_project_updated', 'candidate_project', id, {
          changedFields: Object.keys(projectData)
        });
      }

      return project || null;
    } catch (error) {
      this.logError('UPDATE', 'candidate_projects', error, { projectId: id });
      throw error;
    }
  }

  async deleteProject(id: string): Promise<void> {
    const startTime = this.startTimer();

    try {
      await this.db.delete(candidateProjects).where(eq(candidateProjects.id, id));

      this.logOperation('DELETE', 'candidate_projects', startTime, { projectId: id });
      this.logger.business('candidate_project_deleted', 'candidate_project', id);
    } catch (error) {
      this.logError('DELETE', 'candidate_projects', error, { projectId: id });
      throw error;
    }
  }

  // Reference operations
  async addReference(referenceData: NewCandidateReference): Promise<CandidateReference> {
    const startTime = this.startTimer();

    try {
      const [reference] = await this.db.insert(candidateReferences).values(referenceData).returning();

      this.logOperation('INSERT', 'candidate_references', startTime, {
        candidateId: referenceData.candidateId,
        referenceName: referenceData.name
      });

      this.logger.business('candidate_reference_added', 'candidate_reference', reference.id, {
        candidateId: referenceData.candidateId,
        referenceName: referenceData.name,
        relationship: referenceData.relationship
      });

      return reference;
    } catch (error) {
      this.logError('INSERT', 'candidate_references', error, { candidateId: referenceData.candidateId });
      throw error;
    }
  }

  async getCandidateReferences(candidateId: string): Promise<CandidateReference[]> {
    const startTime = this.startTimer();

    try {
      const references = await this.db
        .select()
        .from(candidateReferences)
        .where(eq(candidateReferences.candidateId, candidateId))
        .orderBy(desc(candidateReferences.isVerified), asc(candidateReferences.name));

      this.logOperation('SELECT', 'candidate_references', startTime, {
        candidateId,
        resultCount: references.length
      });

      return references;
    } catch (error) {
      this.logError('SELECT', 'candidate_references', error, { candidateId });
      throw error;
    }
  }

  async updateReference(id: string, referenceData: Partial<NewCandidateReference>): Promise<CandidateReference | null> {
    const startTime = this.startTimer();

    try {
      const [reference] = await this.db
        .update(candidateReferences)
        .set({ ...referenceData, updatedAt: new Date() })
        .where(eq(candidateReferences.id, id))
        .returning();

      this.logOperation('UPDATE', 'candidate_references', startTime, {
        referenceId: id,
        updated: !!reference
      });

      if (reference) {
        this.logger.business('candidate_reference_updated', 'candidate_reference', id, {
          changedFields: Object.keys(referenceData)
        });
      }

      return reference || null;
    } catch (error) {
      this.logError('UPDATE', 'candidate_references', error, { referenceId: id });
      throw error;
    }
  }

  async deleteReference(id: string): Promise<void> {
    const startTime = this.startTimer();

    try {
      await this.db.delete(candidateReferences).where(eq(candidateReferences.id, id));

      this.logOperation('DELETE', 'candidate_references', startTime, { referenceId: id });
      this.logger.business('candidate_reference_deleted', 'candidate_reference', id);
    } catch (error) {
      this.logError('DELETE', 'candidate_references', error, { referenceId: id });
      throw error;
    }
  }

  // Analytics and statistics
  async getCandidateStats(): Promise<CandidateStats> {
    const startTime = this.startTimer();

    try {
      const [totalCount] = await this.db
        .select({ count: count() })
        .from(candidates);

      const [activeCount] = await this.db
        .select({ count: count() })
        .from(candidates)
        .where(eq(candidates.status, 'active'));

      const oneMonthAgo = new Date();
      oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

      const [newThisMonth] = await this.db
        .select({ count: count() })
        .from(candidates)
        .where(gt(candidates.createdAt, oneMonthAgo));

      // Experience level distribution
      const experienceLevelStats = await this.db
        .select({
          experienceLevel: candidates.experienceLevel,
          count: count()
        })
        .from(candidates)
        .where(eq(candidates.status, 'active'))
        .groupBy(candidates.experienceLevel);

      const candidatesByExperienceLevel: Record<string, number> = {};
      experienceLevelStats.forEach(stat => {
        if (stat.experienceLevel) {
          candidatesByExperienceLevel[stat.experienceLevel] = stat.count;
        }
      });

      // Get top skills (simplified - would need more complex JSON aggregation for full implementation)
      const topSkills = await this.getTopSkills();

      this.logOperation('SELECT', 'candidates', startTime, { action: 'stats_aggregation' });

      return {
        totalCandidates: totalCount.count,
        activeCandidates: activeCount.count,
        newCandidatesThisMonth: newThisMonth.count,
        candidatesByExperienceLevel,
        topSkills,
        candidatesByLocation: {}, // Would need location data analysis
      };
    } catch (error) {
      this.logError('SELECT', 'candidates', error, { action: 'stats_aggregation' });
      throw error;
    }
  }

  private async getTopSkills(): Promise<Array<{ skill: string; count: number }>> {
    try {
      // This is a simplified version - in practice, you'd want more sophisticated JSON aggregation
      const result = await this.db.execute(sql`
        SELECT skill_name, COUNT(*) as skill_count
        FROM (
          SELECT jsonb_array_elements(skills)->>'name' as skill_name
          FROM candidates 
          WHERE status = 'active' AND skills IS NOT NULL
        ) skills_expanded
        GROUP BY skill_name
        ORDER BY skill_count DESC
        LIMIT 10
      `);

      return result.map((row: any) => ({
        skill: row.skill_name,
        count: parseInt(row.skill_count)
      }));
    } catch (error) {
      this.logger.warn('Failed to get top skills', { error: (error as Error).message });
      return [];
    }
  }

  // Utility methods
  async getFullCandidateProfile(candidateId: string): Promise<{
    candidate: CandidateProfile | null;
    education: CandidateEducation[];
    experience: CandidateExperience[];
    projects: CandidateProject[];
    references: CandidateReference[];
  }> {
    const startTime = this.startTimer();

    try {
      const candidate = await this.getCandidateProfile(candidateId);
      if (!candidate) {
        return {
          candidate: null,
          education: [],
          experience: [],
          projects: [],
          references: [],
        };
      }

      const [education, experience, projects, references] = await Promise.all([
        this.getCandidateEducation(candidateId),
        this.getCandidateExperience(candidateId),
        this.getCandidateProjects(candidateId),
        this.getCandidateReferences(candidateId),
      ]);

      this.logOperation('SELECT', 'candidates', startTime, {
        candidateId,
        action: 'full_profile',
        educationCount: education.length,
        experienceCount: experience.length,
        projectsCount: projects.length,
        referencesCount: references.length
      });

      return {
        candidate,
        education,
        experience,
        projects,
        references,
      };
    } catch (error) {
      this.logError('SELECT', 'candidates', error, { candidateId, action: 'full_profile' });
      throw error;
    }
  }

  async findCandidatesBySkills(skills: string[], limit = 20): Promise<Candidate[]> {
    const startTime = this.startTimer();

    try {
      // This uses JSON operators to search within the skills array
      const result = await this.db
        .select()
        .from(candidates)
        .where(
          and(
            eq(candidates.status, 'active'),
            sql`${candidates.skills} @> ${JSON.stringify(skills.map(skill => ({ name: skill })))}`
          )
        )
        .orderBy(desc(candidates.lastActiveAt))
        .limit(limit);

      this.logOperation('SELECT', 'candidates', startTime, {
        skills,
        resultCount: result.length,
        action: 'search_by_skills'
      });

      return result;
    } catch (error) {
      this.logError('SELECT', 'candidates', error, { skills, action: 'search_by_skills' });
      throw error;
    }
  }

  async getCandidatesByCompany(company: string): Promise<Candidate[]> {
    const startTime = this.startTimer();

    try {
      const result = await this.db
        .select()
        .from(candidates)
        .where(
          and(
            eq(candidates.status, 'active'),
            or(
              ilike(candidates.currentCompany, `%${company}%`),
              sql`EXISTS (
                SELECT 1 FROM ${candidateExperience} 
                WHERE ${candidateExperience.candidateId} = ${candidates.id} 
                AND ${candidateExperience.company} ILIKE ${'%' + company + '%'}
              )`
            )
          )
        )
        .orderBy(desc(candidates.lastActiveAt));

      this.logOperation('SELECT', 'candidates', startTime, {
        company,
        resultCount: result.length,
        action: 'search_by_company'
      });

      return result;
    } catch (error) {
      this.logError('SELECT', 'candidates', error, { company, action: 'search_by_company' });
      throw error;
    }
  }

  async cleanupInactiveCandidates(): Promise<void> {
    const startTime = this.startTimer();

    try {
      // Mark candidates as inactive if they haven't been active for 2 years
      const twoYearsAgo = new Date();
      twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);

      const result = await this.db
        .update(candidates)
        .set({ status: 'inactive', updatedAt: new Date() })
        .where(
          and(
            eq(candidates.status, 'active'),
            or(
              gt(candidates.lastActiveAt, twoYearsAgo),
              and(
                sql`${candidates.lastActiveAt} IS NULL`,
                gt(candidates.createdAt, twoYearsAgo)
              )
            )
          )
        )
        .returning({ id: candidates.id });

      this.logOperation('UPDATE', 'candidates', startTime, {
        action: 'cleanup_inactive',
        candidatesMarkedInactive: result.length
      });

      this.logger.info('Inactive candidates cleanup completed', {
        candidatesMarkedInactive: result.length,
        cutoffDate: twoYearsAgo.toISOString()
      });
    } catch (error) {
      this.logError('UPDATE', 'candidates', error, { action: 'cleanup_inactive' });
      throw error;
    }
  }

  async getCandidatesWithAvailability(): Promise<Candidate[]> {
    const startTime = this.startTimer();

    try {
      const result = await this.db
        .select()
        .from(candidates)
        .where(
          and(
            eq(candidates.status, 'active'),
            sql`${candidates.availability} IS NOT NULL AND ${candidates.availability} != '{}'`
          )
        )
        .orderBy(desc(candidates.lastActiveAt));

      this.logOperation('SELECT', 'candidates', startTime, {
        resultCount: result.length,
        action: 'candidates_with_availability'
      });

      return result;
    } catch (error) {
      this.logError('SELECT', 'candidates', error, { action: 'candidates_with_availability' });
      throw error;
    }
  }

  async getCandidatesBySalaryRange(minSalary: number, maxSalary: number, currency = 'USD'): Promise<Candidate[]> {
    const startTime = this.startTimer();

    try {
      const result = await this.db
        .select()
        .from(candidates)
        .where(
          and(
            eq(candidates.status, 'active'),
            sql`(${candidates.salaryExpectations}->>'currency' = ${currency} AND 
                 (${candidates.salaryExpectations}->>'minSalary')::numeric <= ${maxSalary} AND
                 (${candidates.salaryExpectations}->>'maxSalary')::numeric >= ${minSalary})`
          )
        )
        .orderBy(desc(candidates.lastActiveAt));

      this.logOperation('SELECT', 'candidates', startTime, {
        minSalary,
        maxSalary,
        currency,
        resultCount: result.length,
        action: 'search_by_salary_range'
      });

      return result;
    } catch (error) {
      this.logError('SELECT', 'candidates', error, {
        minSalary,
        maxSalary,
        currency,
        action: 'search_by_salary_range'
      });
      throw error;
    }
  }

  async markCandidateAsInactive(id: string, reason?: string): Promise<void> {
    const startTime = this.startTimer();

    try {
      await this.db
        .update(candidates)
        .set({
          status: 'inactive',
          updatedAt: new Date(),
          notes: reason ? `Marked inactive: ${reason}` : 'Marked as inactive'
        })
        .where(eq(candidates.id, id));

      this.logOperation('UPDATE', 'candidates', startTime, {
        candidateId: id,
        action: 'mark_inactive',
        reason
      });

      this.logger.business('candidate_marked_inactive', 'candidate', id, { reason });
    } catch (error) {
      this.logError('UPDATE', 'candidates', error, { candidateId: id, action: 'mark_inactive' });
      throw error;
    }
  }

  async bulkUpdateCandidateStatus(candidateIds: string[], status: 'active' | 'inactive' | 'blocked'): Promise<void> {
    const startTime = this.startTimer();

    try {
      await this.db
        .update(candidates)
        .set({ status, updatedAt: new Date() })
        .where(inArray(candidates.id, candidateIds));

      this.logOperation('UPDATE', 'candidates', startTime, {
        action: 'bulk_status_update',
        candidateCount: candidateIds.length,
        newStatus: status
      });

      this.logger.business('candidates_bulk_status_update', 'candidate', 'bulk', {
        candidateIds,
        newStatus: status,
        count: candidateIds.length
      });
    } catch (error) {
      this.logError('UPDATE', 'candidates', error, {
        action: 'bulk_status_update',
        candidateIds,
        newStatus: status
      });
      throw error;
    }
  }

  async getRecentCandidates(days = 30, limit = 50): Promise<Candidate[]> {
    const startTime = this.startTimer();

    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);

      const result = await this.db
        .select()
        .from(candidates)
        .where(
          and(
            eq(candidates.status, 'active'),
            gt(candidates.createdAt, cutoffDate)
          )
        )
        .orderBy(desc(candidates.createdAt))
        .limit(limit);

      this.logOperation('SELECT', 'candidates', startTime, {
        days,
        limit,
        resultCount: result.length,
        action: 'recent_candidates'
      });

      return result;
    } catch (error) {
      this.logError('SELECT', 'candidates', error, { days, limit, action: 'recent_candidates' });
      throw error;
    }
  }

  async getCandidateCount(): Promise<number> {
    const startTime = this.startTimer();

    try {
      const [result] = await this.db
        .select({ count: count() })
        .from(candidates)
        .where(eq(candidates.status, 'active'));

      this.logOperation('SELECT', 'candidates', startTime, {
        count: result.count,
        action: 'count_active'
      });

      return result.count;
    } catch (error) {
      this.logError('SELECT', 'candidates', error, { action: 'count_active' });
      throw error;
    }
  }

  async searchCandidatesWithPagination(
    filters: CandidateSearchFilters,
    page = 1,
    pageSize = 20
  ): Promise<{
    candidates: Candidate[];
    totalCount: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    totalPages: number;
  }> {
    const startTime = this.startTimer();
    const offset = (page - 1) * pageSize;

    try {
      // Get total count
      const [totalResult] = await this.db
        .select({ count: count() })
        .from(candidates)
        .where(eq(candidates.status, 'active'));

      // Get paginated results
      const candidateResults = await this.searchCandidates(filters, pageSize, offset);

      const totalCount = totalResult.count;
      const totalPages = Math.ceil(totalCount / pageSize);

      this.logOperation('SELECT', 'candidates', startTime, {
        page,
        pageSize,
        totalCount,
        resultCount: candidateResults.length,
        action: 'paginated_search'
      });

      return {
        candidates: candidateResults,
        totalCount,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
        totalPages,
      };
    } catch (error) {
      this.logError('SELECT', 'candidates', error, {
        page,
        pageSize,
        filters,
        action: 'paginated_search'
      });
      throw error;
    }
  }

  async getCandidatesByExperienceLevel(
    experienceLevel: CandidateExperienceLevel,
    limit = 50
  ): Promise<Candidate[]> {
    const startTime = this.startTimer();

    try {
      const result = await this.db
        .select()
        .from(candidates)
        .where(
          and(
            eq(candidates.status, 'active'),
            eq(candidates.experienceLevel, experienceLevel)
          )
        )
        .orderBy(desc(candidates.lastActiveAt))
        .limit(limit);

      this.logOperation('SELECT', 'candidates', startTime, {
        experienceLevel,
        limit,
        resultCount: result.length,
        action: 'search_by_experience_level'
      });

      return result;
    } catch (error) {
      this.logError('SELECT', 'candidates', error, {
        experienceLevel,
        limit,
        action: 'search_by_experience_level'
      });
      throw error;
    }
  }

  async updateCandidateSkills(candidateId: string, skills: any[]): Promise<Candidate | null> {
    const startTime = this.startTimer();

    try {
      const [candidate] = await this.db
        .update(candidates)
        .set({ skills, updatedAt: new Date() })
        .where(eq(candidates.id, candidateId))
        .returning();

      this.logOperation('UPDATE', 'candidates', startTime, {
        candidateId,
        skillsCount: skills.length,
        action: 'update_skills'
      });

      if (candidate) {
        this.logger.business('candidate_skills_updated', 'candidate', candidateId, {
          skillsCount: skills.length,
          skillNames: skills.map(s => s.name)
        });
      }

      return candidate || null;
    } catch (error) {
      this.logError('UPDATE', 'candidates', error, {
        candidateId,
        skillsCount: skills.length,
        action: 'update_skills'
      });
      throw error;
    }
  }
}