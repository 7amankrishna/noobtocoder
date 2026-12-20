# Phase 3 status

My learning offers 196 program entries across four languages. The 92 added programs have 148 native output checks. Firebase Auth and Firestore run against the demo emulators in CI. The production app remains in guest mode until configured. The independent OpenJDK host remains deferred.

# V3 status

Runtime is now the workspace default. [Public browser checks](https://github.com/7amankrishna/noobtocoder/actions/runs/49701110002) cover Python, C and C++ and confirm an explicit service requirement for Java. [Sandbox checks](https://github.com/7amankrishna/noobtocoder/actions/runs/49700858402) exercise all four languages over HTTP with gVisor on a disposable VM. Java and GDB need a real protected host for public use. Remaining work includes provisioning, operational monitoring, wider library coverage and richer native observers. No public worker or account backend was provisioned by these checks.

# V2 status

The [live frontend](https://noobtocoder.vercel.app/) has separate Learn and Syntax routes. The React migration is the default. The obsolete Classic workspace has been retired; the React workspace is the entry point. Learning studio, cloud adapter, achievements, comparisons and tutoring remain accessible.

The current release includes 104 course variants, ten pattern generators per language, a teaching worker, iteration explorer, variable history, clickable print origins and experimental native tracing code. See [the test report](TESTING.md).

**Open work.** Native services are not provisioned. Deployment isolation, identity-provider setup and browser AI are environment dependent. The course does not yet cover every advanced language feature. The coverage register and roadmap track these gaps.
