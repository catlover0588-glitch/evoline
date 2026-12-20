"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { loadCollection } from "@/lib/collection";
import { buildPlan, type Incubating } from "@/lib/plan";
import { useStored } from "@/lib/useStored";
import {
  claimResearchReward,
  EMPTY_TRAINER_PROFILE,
  getLevelProgress,
  getResearchTasks,
  getTrainerBadges,
  recordCollectionProgress,
  type ResearchTask,
  type TrainerProfile,
} from "@/lib/trainerProgress";
import { useCollection } from "@/lib/useCollection";

function BadgeSeal({ unlocked }: { unlocked: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={`trainer-badge-seal${unlocked ? " unlocked" : ""}`}
      viewBox="0 0 32 32"
      fill="none"
    >
      <path d="m16 2.5 4 3.2 5.1-.2 1.8 4.8 4.2 3-1.6 4.9.9 5-4.4 2.7-2.2 4.6-5.1-.6-4.7 2-3.8-3.4-5.1-.5-1.5-4.9-3.9-3.3 1.9-4.8-.6-5 4.6-2.5 2.4-4.5 5.1.9z" />
      <path d="m16 9 2 4 4.5.7-3.2 3.1.8 4.5-4.1-2.1-4.1 2.1.8-4.5-3.2-3.1L14 13z" />
    </svg>
  );
}

function ResearchRow({
  task,
  claimed,
  onClaim,
}: {
  task: ResearchTask;
  claimed: boolean;
  onClaim: (task: ResearchTask) => void;
}) {
  const complete = task.progress >= task.target;
  const percent = Math.min(100, (task.progress / task.target) * 100);

  return (
    <li className="trainer-research-row">
      <div className="trainer-research-copy">
        <div className="trainer-research-title">
          <span className="trainer-period">{task.period}</span>
          <strong>{task.title}</strong>
        </div>
        <p className="muted">{task.detail}</p>
        <div
          className="trainer-progress-track"
          role="progressbar"
          aria-label={`${task.title} progress`}
          aria-valuemin={0}
          aria-valuemax={task.target}
          aria-valuenow={Math.min(task.progress, task.target)}
        >
          <span className="trainer-progress-fill" style={{ width: `${percent}%` }} />
        </div>
        <span className="trainer-research-count">
          {Math.min(task.progress, task.target)} / {task.target}
        </span>
      </div>
      <div className="trainer-research-reward">
        <span>+{task.reward} XP</span>
        <button
          className={`btn ${complete ? "" : "btn-ghost"} trainer-claim`}
          disabled={!complete || claimed}
          onClick={() => onClaim(task)}
        >
          {claimed ? "Claimed" : complete ? "Claim reward" : "In progress"}
        </button>
      </div>
    </li>
  );
}

export default function TrainerHQ() {
  const { list, ready } = useCollection();
  const candy = useStored<Record<string, number>>("evoline_candy_v1", {});
  const incubator = useStored<Incubating[]>("evoline_incubator_v1", []);
  const [profile, setProfile] = useState<TrainerProfile>(EMPTY_TRAINER_PROFILE);
  const [now, setNow] = useState(() => new Date());
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const result = recordCollectionProgress(list);
    setProfile(result.profile);
    setError(result.error ?? "");
  }, [list, ready]);

  const tasks = useMemo(() => getResearchTasks(list, now), [list, now]);
  const badges = useMemo(() => getTrainerBadges(profile), [profile]);
  const level = getLevelProgress(profile.xp);
  const plan = useMemo(
    () => buildPlan({ entries: list, candy: candy.value, incubator: incubator.value, now }),
    [list, candy.value, incubator.value, now]
  );
  const trainerLevel = (
    <div className="trainer-level">
      <div className="trainer-level-mark" aria-label={`Trainer level ${level.level}`}>
        <span>LEVEL</span>
        <strong>{level.level}</strong>
      </div>
      <div className="trainer-level-progress">
        <div className="trainer-level-label">
          <strong>Trainer progress</strong>
          <span>{profile.xp.toLocaleString()} total XP</span>
        </div>
        <div
          className="trainer-progress-track trainer-level-track"
          role="progressbar"
          aria-label="Progress to next Trainer level"
          aria-valuemin={0}
          aria-valuemax={level.needed}
          aria-valuenow={level.current}
        >
          <span className="trainer-progress-fill" style={{ width: `${level.percent}%` }} />
        </div>
        <span className="trainer-level-caption">
          {level.current} / {level.needed} XP to level {level.level + 1}
        </span>
      </div>
      <div className="trainer-total">
        <strong>{profile.totalLogged.toLocaleString()}</strong>
        <span>entries logged</span>
      </div>
    </div>
  );

  function claim(task: ResearchTask) {
    const result = claimResearchReward(task);
    setProfile(result.profile);
    setError(result.error ?? "");
    if (!result.error) {
      setNotice(`${task.reward} XP added to your Trainer progress.`);
      window.setTimeout(() => setNotice(""), 3000);
    }
  }

  return (
    <section className="trainer-hq" aria-labelledby="trainer-hq-title">
      <div className="trainer-hq-head">
        <div>
          <h2 id="trainer-hq-title">Trainer HQ</h2>
          <p className="muted">Local progress, field research, and your next evolution goals.</p>
        </div>
        <Link className="btn btn-ghost" href="/plan">Open Trainer Plan</Link>
      </div>

      {!ready ? (
        <>
          {trainerLevel}
          <p className="muted trainer-loading">Loading your local progress…</p>
        </>
      ) : (
        <>
          <section className="trainer-journey" aria-labelledby="trainer-journey-title">
            <div className="trainer-section-head">
              <div>
                <h3 id="trainer-journey-title">Evolution journey</h3>
                <p className="muted">A few next steps from the Pokémon you have logged.</p>
              </div>
              <Link className="trainer-text-link" href="/plan">See all evolution goals</Link>
            </div>
            {!candy.ready || !incubator.ready ? (
              <p className="muted">Loading your plan…</p>
            ) : plan.length === 0 ? (
              <p className="muted">
                Add Pokémon to your collection to build your first evolution journey.{" "}
                <Link className="trainer-text-link" href="/collection">Open collection</Link>
              </p>
            ) : (
              <ol className="trainer-journey-list">
                {plan.slice(0, 3).map((action) => (
                  <li className="trainer-journey-item" key={action.id}>
                    <div>
                      <strong>{action.title}</strong>
                      <p className="muted">{action.detail}</p>
                      {action.progress && (
                        <div
                          className="trainer-progress-track"
                          role="progressbar"
                          aria-label={`${action.title} progress`}
                          aria-valuemin={0}
                          aria-valuemax={action.progress.target}
                          aria-valuenow={Math.min(action.progress.current, action.progress.target)}
                        >
                          <span
                            className="trainer-progress-fill"
                            style={{
                              width: `${Math.min(
                                100,
                                (action.progress.current / action.progress.target) * 100
                              )}%`,
                            }}
                          />
                        </div>
                      )}
                    </div>
                    <Link
                      className="trainer-journey-open"
                      href={action.href ?? "/plan"}
                      aria-label={`Open plan for ${action.title}`}
                    >
                      View goal
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {trainerLevel}

          <div className="trainer-feature-grid">
            <section className="trainer-section" aria-labelledby="trainer-research-title">
              <div className="trainer-section-head">
                <h3 id="trainer-research-title">Field research</h3>
                <span className="muted">No streaks. Progress resets on its own schedule.</span>
              </div>
              <ul className="trainer-research-list">
                {tasks.map((task) => (
                  <ResearchRow
                    key={task.id}
                    task={task}
                    claimed={profile.claimedResearch.includes(task.id)}
                    onClaim={claim}
                  />
                ))}
              </ul>
              <Link className="trainer-text-link" href="/collection">Add Pokémon to your collection</Link>
              {notice && <p className="trainer-notice" role="status">{notice}</p>}
              {error && <p className="warn trainer-error" role="alert">{error}</p>}
            </section>

            <section className="trainer-section" aria-labelledby="trainer-badges-title">
              <div className="trainer-section-head">
                <h3 id="trainer-badges-title">Milestone badges</h3>
                <Link className="trainer-text-link" href="/matrix">View Dex matrix</Link>
              </div>
              <ul className="trainer-badge-list">
                {badges.map((badge) => (
                  <li
                    className={`trainer-badge${badge.unlocked ? " is-unlocked" : ""}`}
                    key={badge.id}
                  >
                    <BadgeSeal unlocked={badge.unlocked} />
                    <div className="trainer-badge-copy">
                      <strong>{badge.title}</strong>
                      <span>{badge.detail}</span>
                      {!badge.unlocked && (
                        <span className="trainer-badge-progress">
                          {badge.progress} / {badge.target}
                        </span>
                      )}
                    </div>
                    <span className="trainer-badge-state">
                      {badge.unlocked ? "Earned" : "Locked"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </section>
  );
}
