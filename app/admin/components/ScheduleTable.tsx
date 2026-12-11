'use client';
import DroppableCell from './DroppableCell';
import InternPill from './InternPill';
import { useState } from 'react';
import type { CompleteSchedule } from '@/app/lib/types';
import { displayRosterMember } from '@/app/lib/roster-member';
import { createScheduleCellId } from '@/app/lib/schedule-cell';

interface EditableTableProps {
  scheduleData: CompleteSchedule;
  subunits: string[];
  masterInternList: string[];
  onInternRemove: (internName: string, internIndex: number, fromCellId: string) => void;
  onInternAdd: (internName: string, toCellId: string) => void;
  readOnly?: boolean;
}

function AddInternDropdown({ cellId, masterInternList, onInternAdd }: { cellId: string; masterInternList: string[]; onInternAdd: (internName: string, toCellId: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [selectedIntern, setSelectedIntern] = useState('');

  if (!editing) {
    return <button type="button" onClick={() => setEditing(true)} className="mt-1 rounded px-1 text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900">+ Add Intern</button>;
  }

  const handleAdd = () => {
    if (!selectedIntern) return;
    onInternAdd(selectedIntern, cellId);
    setSelectedIntern('');
    setEditing(false);
  };

  return (
    <div className="mt-1 flex min-w-44 items-center gap-1">
      <select autoFocus value={selectedIntern} onChange={(event) => setSelectedIntern(event.target.value)} className="w-full rounded border-gray-300 text-xs text-gray-900">
        <option value="">Select intern</option>
        {masterInternList.map((intern) => <option key={intern} value={intern}>{displayRosterMember(intern)}</option>)}
      </select>
      <button type="button" onClick={handleAdd} disabled={!selectedIntern} className="rounded bg-gray-200 px-1 text-xs hover:bg-gray-300 disabled:opacity-50">+</button>
      <button type="button" onClick={() => setEditing(false)} className="rounded px-1 text-xs text-slate-500 hover:bg-slate-100" aria-label="Cancel adding intern">×</button>
    </div>
  );
}

export default function ScheduleTable({
  scheduleData,
  subunits,
  masterInternList,
  onInternRemove,
  onInternAdd,
  readOnly = false,
}: EditableTableProps) {
  const weekRanges = Object.keys(scheduleData);

  return (
    <table className="min-w-full bg-white">
      <thead className="bg-gray-100 border-b-2 border-gray-300">
        <tr>
          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">
            Wk
          </th>
          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">
            Week
          </th>
          {subunits.map((subunit) => (
            <th
              key={subunit}
              className="px-4 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider"
            >
              {subunit}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-200">
        {weekRanges.map((week, index) => (
          <tr key={week}>
            <td className="px-4 py-4 whitespace-nowrap font-semibold text-sm text-gray-700">
              {index + 1}
            </td>
            <td className="px-4 py-4 font-mono text-sm text-gray-700">
              {week}
            </td>
            {subunits.map((subunit) => {
              const cellId = createScheduleCellId(week, subunit);
              const internsInCell = scheduleData[week]?.[subunit] || [];
              return (
                <DroppableCell key={cellId} id={cellId}>
                  {internsInCell.map((internName, internIndex) => {
                    const internId = `${cellId}:${internIndex}:${internName}`;
                    return (
                      <InternPill
                        key={internId}
                        id={internId}
                        name={internName}
                        cellId={cellId}
                        internIndex={internIndex}
                        onRemove={() => onInternRemove(internName, internIndex, cellId)}
                        readOnly={readOnly}
                      />
                    );
                  })}
                  {!readOnly && <AddInternDropdown cellId={cellId} masterInternList={masterInternList} onInternAdd={onInternAdd} />}
                </DroppableCell>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
