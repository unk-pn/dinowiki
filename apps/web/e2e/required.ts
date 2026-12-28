import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult,
} from '@playwright/test/reporter';

const testFilter =
  /^(?:-g|--(?:grep|grep-invert|last-failed|only-changed|test-list|test-list-invert|shard)(?:=|$))/;
const optionWithValue =
  /^(?:-c|--config|-j|--workers|--project|--timeout|--retries|--repeat-each)$/;

function requiredProjects(config: FullConfig, suite: Suite) {
  if (process.env.CI) return config.projects.map((project) => project.name);

  // Playwright applies --project to filteredProjects, but file and title filters
  // can legitimately leave only a subset of those projects in the root suite.
  const args = config.argv.slice(3);
  const targeted = args.some(
    (arg, index) =>
      testFilter.test(arg) || (!arg.startsWith('-') && !optionWithValue.test(args[index - 1] ?? ''))
  );
  if (targeted) return suite.suites.map((project) => project.title);
  return config.filteredProjects.map((project) => project.name);
}

export default class RequiredSuite implements Reporter {
  private pending = new Set<string>();
  private skipped: string[] = [];
  private passed = false;

  onBegin(config: FullConfig, suite: Suite) {
    this.pending = new Set(requiredProjects(config, suite));
  }

  onTestEnd(test: TestCase, result: TestResult) {
    if (result.status === 'skipped') this.skipped.push(test.titlePath().slice(1).join(' › '));
    if (result.status === 'passed') {
      this.passed = true;
      this.pending.delete(test.parent.project()?.name ?? '');
    }
  }

  async onEnd(result: FullResult) {
    if (result.status !== 'passed') return undefined;
    for (const title of this.skipped) console.error('Skipped browser test: ' + title);
    for (const project of this.pending) console.error('No browser tests passed in ' + project);
    if (!this.passed && !this.pending.size) console.error('No browser scenarios executed');
    if (!this.passed || this.pending.size || this.skipped.length) {
      return { status: 'failed' as const };
    }
    return undefined;
  }
}
