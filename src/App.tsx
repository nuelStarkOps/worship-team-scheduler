import React, { useState, useEffect, useMemo } from 'react';
import { UserPlus, Trash2, Calendar, CheckSquare, RefreshCw, Copy, Download, AlertTriangle, Music } from 'lucide-react';

type Role = 'Lead Vocal' | 'Backup Vocal' | 'Musician';

interface Member {
  id: string;
  name: string;
  role: Role;
}

type Availability = Record<string, Record<string, boolean>>;

interface RosterDay {
  date: string;
  leadVocal: Member | null;
  backupVocals: Member[];
  musicians: Member[];
  warnings: string[];
}

const generateId = () => Math.random().toString(36).substring(2, 11);

const formatDate = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export default function App() {
  const [activeTab, setActiveTab] = useState<'team' | 'availability' | 'roster'>('team');
  
  const [members, setMembers] = useState<Member[]>(() => {
    const saved = localStorage.getItem('worship-members');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [monthStr, setMonthStr] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  
  const [availability, setAvailability] = useState<Availability>(() => {
    const saved = localStorage.getItem('worship-availability');
    return saved ? JSON.parse(saved) : {};
  });
  
  const [roster, setRoster] = useState<RosterDay[]>([]);

  useEffect(() => {
    localStorage.setItem('worship-members', JSON.stringify(members));
  }, [members]);

  useEffect(() => {
    localStorage.setItem('worship-availability', JSON.stringify(availability));
  }, [availability]);

  const sundays = useMemo(() => {
    if (!monthStr) return [];
    const [year, month] = monthStr.split('-').map(Number);
    const days = [];
    const date = new Date(year, month - 1, 1);
    while (date.getDay() !== 0) {
      date.setDate(date.getDate() + 1);
    }
    while (date.getMonth() === month - 1) {
      days.push(new Date(date));
      date.setDate(date.getDate() + 7);
    }
    return days;
  }, [monthStr]);

  const handleGenerateRoster = () => {
    const assignmentCounts: Record<string, number> = {};
    members.forEach(m => assignmentCounts[m.id] = 0);

    const newRoster: RosterDay[] = [];

    sundays.forEach(sunday => {
      const dateStr = formatDate(sunday);
      
      const availableLeads = members.filter(m => m.role === 'Lead Vocal' && availability[m.id]?.[dateStr]);
      const availableBackups = members.filter(m => (m.role === 'Backup Vocal' || m.role === 'Lead Vocal') && availability[m.id]?.[dateStr]);
      const availableMusicians = members.filter(m => m.role === 'Musician' && availability[m.id]?.[dateStr]);

      let chosenLead: Member | null = null;
      if (availableLeads.length > 0) {
        availableLeads.sort((a, b) => {
          if (assignmentCounts[a.id] === assignmentCounts[b.id]) return Math.random() - 0.5;
          return assignmentCounts[a.id] - assignmentCounts[b.id];
        });
        chosenLead = availableLeads[0];
        assignmentCounts[chosenLead.id]++;
      }

      let chosenBackups: Member[] = [];
      const eligibleBackups = availableBackups.filter(m => m.id !== chosenLead?.id);
      
      if (eligibleBackups.length > 0) {
        eligibleBackups.sort((a, b) => {
          if (assignmentCounts[a.id] === assignmentCounts[b.id]) return Math.random() - 0.5;
          return assignmentCounts[a.id] - assignmentCounts[b.id];
        });
        
        const numToPick = Math.min(3, eligibleBackups.length);
        chosenBackups = eligibleBackups.slice(0, numToPick);
        chosenBackups.forEach(m => assignmentCounts[m.id]++);
      }

      const chosenMusicians = [...availableMusicians];
      chosenMusicians.forEach(m => assignmentCounts[m.id]++);

      const warnings: string[] = [];
      if (!chosenLead) warnings.push('No Lead Vocal available');
      if (chosenBackups.length < 2) warnings.push(`Only ${chosenBackups.length} Backup Vocal(s) available (minimum 2)`);

      newRoster.push({
        date: dateStr,
        leadVocal: chosenLead,
        backupVocals: chosenBackups,
        musicians: chosenMusicians,
        warnings
      });
    });

    setRoster(newRoster);
    setActiveTab('roster');
  };

  const TeamSetup = () => {
    const [newName, setNewName] = useState('');
    const [newRole, setNewRole] = useState<Role>('Lead Vocal');

    const handleAdd = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newName.trim()) return;
      setMembers([...members, { id: generateId(), name: newName.trim(), role: newRole }]);
      setNewName('');
    };

    const removeMember = (id: string) => {
      setMembers(members.filter(m => m.id !== id));
      const newAvail = { ...availability };
      delete newAvail[id];
      setAvailability(newAvail);
    };

    return (
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h2 className="text-lg font-semibold mb-4">Add Team Member</h2>
          <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-4">
            <input 
              type="text" 
              value={newName} 
              onChange={e => setNewName(e.target.value)} 
              placeholder="Enter name..." 
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
            <select 
              value={newRole} 
              onChange={e => setNewRole(e.target.value as Role)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none bg-white"
            >
              <option value="Lead Vocal">Lead Vocal</option>
              <option value="Backup Vocal">Backup Vocal</option>
              <option value="Musician">Musician</option>
            </select>
            <button type="submit" className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 font-medium">
              <UserPlus className="w-4 h-4" /> Add
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(['Lead Vocal', 'Backup Vocal', 'Musician'] as Role[]).map(role => (
            <div key={role} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 font-medium text-gray-700 flex justify-between items-center">
                {role}s
                <span className="bg-gray-200 text-gray-600 text-xs px-2 py-1 rounded-full">{members.filter(m => m.role === role).length}</span>
              </div>
              <ul className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
                {members.filter(m => m.role === role).map(member => (
                  <li key={member.id} className="px-4 py-3 flex justify-between items-center hover:bg-gray-50">
                    <span>{member.name}</span>
                    <button onClick={() => removeMember(member.id)} className="text-gray-400 hover:text-red-500 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
                {members.filter(m => m.role === role).length === 0 && (
                  <li className="px-4 py-8 text-center text-gray-400 text-sm">No members added yet.</li>
                )}
              </ul>
            </div>
          ))}
        </div>
        
        <div className="flex justify-end">
          <button onClick={() => setActiveTab('availability')} className="bg-gray-900 text-white px-6 py-2 rounded-lg hover:bg-gray-800 transition-colors font-medium">
            Next: Set Availability &rarr;
          </button>
        </div>
      </div>
    );
  };

  const AvailabilitySetup = () => {
    const toggleAvailability = (memberId: string, dateStr: string) => {
      setAvailability(prev => ({
        ...prev,
        [memberId]: {
          ...(prev[memberId] || {}),
          [dateStr]: !prev[memberId]?.[dateStr]
        }
      }));
    };

    const setAllAvailability = (memberId: string, value: boolean) => {
      const newMemberAvail: Record<string, boolean> = {};
      sundays.forEach(sunday => {
        newMemberAvail[formatDate(sunday)] = value;
      });
      setAvailability(prev => ({
        ...prev,
        [memberId]: newMemberAvail
      }));
    };

    return (
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Select Month</h2>
            <p className="text-sm text-gray-500">Choose the month to schedule</p>
          </div>
          <input 
            type="month" 
            value={monthStr} 
            onChange={e => setMonthStr(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          />
        </div>

        {members.length === 0 ? (
          <div className="bg-yellow-50 text-yellow-800 p-4 rounded-lg border border-yellow-200 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5" />
            <p>Please add team members in the Team setup tab first.</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-4 py-3 font-medium text-gray-700">Team Member</th>
                    <th className="px-4 py-3 font-medium text-gray-700">Role</th>
                    {sundays.map(sunday => (
                      <th key={sunday.toISOString()} className="px-4 py-3 font-medium text-gray-700 text-center">
                        <div className="text-xs text-gray-500 uppercase">{sunday.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                        <div>{sunday.getDate()}</div>
                      </th>
                    ))}
                    <th className="px-4 py-3 font-medium text-gray-700 text-center">Quick Select</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {members.map(member => (
                    <tr key={member.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">{member.name}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          member.role === 'Lead Vocal' ? 'bg-purple-100 text-purple-700' :
                          member.role === 'Backup Vocal' ? 'bg-blue-100 text-blue-700' :
                          'bg-emerald-100 text-emerald-700'
                        }`}>
                          {member.role}
                        </span>
                      </td>
                      {sundays.map(sunday => {
                        const dateStr = formatDate(sunday);
                        const isAvail = availability[member.id]?.[dateStr] || false;
                        return (
                          <td key={dateStr} className="px-4 py-3 text-center">
                            <button 
                              onClick={() => toggleAvailability(member.id, dateStr)}
                              className={`w-8 h-8 rounded flex items-center justify-center mx-auto transition-colors ${isAvail ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'}`}
                            >
                              {isAvail && <CheckSquare className="w-5 h-5" />}
                            </button>
                          </td>
                        );
                      })}
                      <td className="px-4 py-3 text-center space-x-2">
                        <button onClick={() => setAllAvailability(member.id, true)} className="text-xs text-indigo-600 hover:text-indigo-800 font-medium">All</button>
                        <span className="text-gray-300">|</span>
                        <button onClick={() => setAllAvailability(member.id, false)} className="text-xs text-gray-500 hover:text-gray-700 font-medium">None</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex justify-between">
          <button onClick={() => setActiveTab('team')} className="text-gray-600 px-4 py-2 hover:text-gray-900 font-medium">
            &larr; Back
          </button>
          <button 
            onClick={handleGenerateRoster} 
            disabled={members.length === 0}
            className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Calendar className="w-4 h-4" /> Generate Roster
          </button>
        </div>
      </div>
    );
  };

  const RosterView = () => {
    const handleCopyText = () => {
      let text = `Worship Team Roster - ${new Date(monthStr + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}\n\n`;
      roster.forEach(day => {
        text += `Date: ${new Date(day.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}\n`;
        text += `Lead Vocal: ${day.leadVocal ? day.leadVocal.name : 'UNASSIGNED'}\n`;
        text += `Backup Vocals: ${day.backupVocals.length > 0 ? day.backupVocals.map(m => m.name).join(', ') : 'None'}\n`;
        text += `Musicians: ${day.musicians.length > 0 ? day.musicians.map(m => m.name).join(', ') : 'None'}\n`;
        if (day.warnings.length > 0) {
          text += `Warnings: ${day.warnings.join(' | ')}\n`;
        }
        text += `\n`;
      });
      navigator.clipboard.writeText(text);
      alert('Copied to clipboard!');
    };

    const handleDownloadCSV = () => {
      let csv = 'Date,Lead Vocal,Backup Vocals,Musicians,Warnings\n';
      roster.forEach(day => {
        const date = new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const lead = day.leadVocal ? day.leadVocal.name : 'UNASSIGNED';
        const backups = `"${day.backupVocals.map(m => m.name).join(', ')}"`;
        const musicians = `"${day.musicians.map(m => m.name).join(', ')}"`;
        const warnings = `"${day.warnings.join(' | ')}"`;
        csv += `${date},${lead},${backups},${musicians},${warnings}\n`;
      });
      
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `worship-roster-${monthStr}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    };

    if (roster.length === 0) {
      return (
        <div className="text-center py-12 bg-white rounded-xl shadow-sm border border-gray-200">
          <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h2 className="text-lg font-medium text-gray-900">No roster generated yet</h2>
          <p className="text-gray-500 mb-6">Go to the Availability tab and generate a roster.</p>
          <button onClick={() => setActiveTab('availability')} className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition-colors font-medium">
            Set Availability
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-gray-900">
            Roster for {new Date(monthStr + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </h2>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleGenerateRoster} className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors font-medium flex items-center gap-2 text-sm">
              <RefreshCw className="w-4 h-4" /> Regenerate
            </button>
            <button onClick={handleCopyText} className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors font-medium flex items-center gap-2 text-sm">
              <Copy className="w-4 h-4" /> Copy Text
            </button>
            <button onClick={handleDownloadCSV} className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors font-medium flex items-center gap-2 text-sm">
              <Download className="w-4 h-4" /> CSV
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-4 font-medium text-gray-700 w-32">Date</th>
                  <th className="px-4 py-4 font-medium text-gray-700 w-1/4">Lead Vocal</th>
                  <th className="px-4 py-4 font-medium text-gray-700 w-1/4">Backup Vocals</th>
                  <th className="px-4 py-4 font-medium text-gray-700 w-1/4">Musicians</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {roster.map(day => (
                  <tr key={day.date} className="hover:bg-gray-50 align-top">
                    <td className="px-4 py-4">
                      <div className="font-medium text-gray-900">{new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}</div>
                      <div className="text-sm text-gray-500">{new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
                    </td>
                    <td className="px-4 py-4">
                      {day.leadVocal ? (
                        <div className="font-medium text-indigo-700 bg-indigo-50 inline-block px-3 py-1 rounded-md">{day.leadVocal.name}</div>
                      ) : (
                        <span className="text-red-500 text-sm font-medium">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {day.backupVocals.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {day.backupVocals.map(m => (
                            <span key={m.id} className="text-sm text-blue-700 bg-blue-50 px-2 py-1 rounded-md border border-blue-100">{m.name}</span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-gray-400 text-sm">None</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {day.musicians.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {day.musicians.map(m => (
                            <span key={m.id} className="text-sm text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-100">{m.name}</span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-gray-400 text-sm">None</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {roster.some(d => d.warnings.length > 0) && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <h3 className="text-red-800 font-medium flex items-center gap-2 mb-2">
              <AlertTriangle className="w-5 h-5" /> Schedule Warnings
            </h3>
            <ul className="list-disc list-inside text-sm text-red-700 space-y-1">
              {roster.map(day => 
                day.warnings.map((w, i) => (
                  <li key={`${day.date}-${i}`}>
                    <strong>{new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}:</strong> {w}
                  </li>
                ))
              )}
            </ul>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans pb-12">
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <Music className="w-6 h-6 text-indigo-600" />
            Worship Scheduler
          </h1>
          <nav className="flex space-x-1 bg-gray-100 p-1 rounded-lg self-start sm:self-auto">
            <button 
              onClick={() => setActiveTab('team')} 
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'team' ? 'bg-white shadow text-indigo-700' : 'text-gray-600 hover:text-gray-900'}`}
            >
              1. Team
            </button>
            <button 
              onClick={() => setActiveTab('availability')} 
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'availability' ? 'bg-white shadow text-indigo-700' : 'text-gray-600 hover:text-gray-900'}`}
            >
              2. Availability
            </button>
            <button 
              onClick={() => setActiveTab('roster')} 
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'roster' ? 'bg-white shadow text-indigo-700' : 'text-gray-600 hover:text-gray-900'}`}
            >
              3. Schedule
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {activeTab === 'team' && <TeamSetup />}
        {activeTab === 'availability' && <AvailabilitySetup />}
        {activeTab === 'roster' && <RosterView />}
      </main>
    </div>
  );
}
