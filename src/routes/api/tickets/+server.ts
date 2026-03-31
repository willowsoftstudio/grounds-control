import 'dotenv/config';
import { getTickets, saveTicket } from '$lib/server/db';
import { runGeminiAgent } from '$lib/server/barista'
import { error, json } from '@sveltejs/kit';

export async function POST({ request }) {
  const body = await request.json();
  const { action, ticketId, payload } = body;

  if (!action) throw error(400, 'Missing action');

  if (action === 'orchestrate') {
    try {
      await runGeminiAgent();
      return json({ success: true });
    } catch (e: any) {
      console.error('[API] Orchestrate error:', e);
      throw error(500, e.message || 'Orchestration failed');
    }
  }

  if (action === 'create') {
    const newTicket = {
      id: payload.id || `T-${Date.now().toString().slice(-6)}`,
      title: payload.title || 'New Ticket',
      description: payload.description || '',
      state: payload.state || '0-backlog',
      status: 'TODO',
      requires_approval: (payload.state || '0-backlog') === '0-backlog',
      human_approved: false,
      skip_tools: !!payload.skip_tools,
      skip_socials: !!payload.skip_socials,
      skip_image: !!payload.skip_image,
      tags: payload.tags || [],
      data: {},
      assigned_to: null,
      history: [
        {
          event: 'Ticket created manually via UI',
          timestamp: Date.now()
        }
      ]
    };
    await saveTicket(newTicket);
    return json({ success: true, ticket: newTicket });
  }

  const tickets = await getTickets();
  const ticket = tickets.find(t => t.id === ticketId);

  if (!ticket) throw error(404, 'Ticket not found');

  if (action === 'approve') {
    ticket.status = 'APPROVED';
    ticket.human_approved = true;
    const oldState = ticket.state;
    
    ticket.history = ticket.history || [];
    ticket.history.push({
      event: `Human approved ticket move from ${oldState}`,
      timestamp: Date.now(),
      human_moved: true
    });

    // Auto-move to todo if it was in backlog
    if (oldState === '0-backlog') {
       ticket.state = '1-todo';
       ticket.status = 'TODO';
       ticket.requires_approval = false;
    }

    await saveTicket(ticket);
  } else if (action === 'deny') {
    ticket.status = 'DENIED';
    ticket.human_approved = false;
    ticket.state = '9-rejected';
    ticket.history = ticket.history || [];
    ticket.history.push({
      event: 'Ticket denied by human; moved to rejected',
      timestamp: Date.now()
    });
    await saveTicket(ticket);
  } else if (action === 'open') {
    ticket.state = '0-backlog';
    ticket.status = 'TODO';
    ticket.human_approved = false;
    ticket.requires_approval = true;
    ticket.history = ticket.history || [];
    ticket.history.push({
      event: 'Human reopened ticket from rejected; moved back to backlog',
      timestamp: Date.now()
    });
    await saveTicket(ticket);
  } else if (action === 'move') {
    const { newState } = payload;
    const oldState = ticket.state;
    const oldStatus = ticket.status;

    ticket.state = newState;
    ticket.assigned_to = null;
    ticket.status = 'TODO';
    
    // If moved from backlog to todo by human
    if (oldState === '0-backlog' && newState === '1-todo') {
      ticket.human_approved = true;
      ticket.history = ticket.history || [];
      ticket.history.push({
        event: 'Human manually moved ticket from backlog to todo',
        timestamp: Date.now(),
        human_moved: true
      });
    }

    // Reset approval if moved from DENIED
    if (oldStatus === 'DENIED') {
      ticket.human_approved = false;
      ticket.history = ticket.history || [];
      ticket.history.push({
        event: 'Human moved ticket from DENIED status; resetting approval requirement',
        timestamp: Date.now()
      });
    }

    // If moved to backlog, reset approval requirements
    if (newState === '0-backlog') {
      ticket.human_approved = false;
      ticket.requires_approval = true;
      ticket.history = ticket.history || [];
      ticket.history.push({
        event: 'Ticket moved to backlog; resetting human approval requirement',
        timestamp: Date.now()
      });
    } else {
      ticket.requires_approval = false;
    }

    await saveTicket(ticket);
  } else if (action === 'update') {
    // Enrich or edit ticket
    const updatedTicket = { ...ticket, ...payload };
    updatedTicket.history = updatedTicket.history || [];

    if (updatedTicket.state === '0-backlog') {
      updatedTicket.requires_approval = true;
    }

    // Log changes to skip flags
    if (payload.skip_tools !== undefined && !!payload.skip_tools !== !!ticket.skip_tools) {
      updatedTicket.skip_tools = !!payload.skip_tools;
      updatedTicket.history.push({
        event: `Human updated skip_tools to ${updatedTicket.skip_tools}`,
        timestamp: Date.now()
      });
    }
    if (payload.skip_socials !== undefined && !!payload.skip_socials !== !!ticket.skip_socials) {
      updatedTicket.skip_socials = !!payload.skip_socials;
      updatedTicket.history.push({
        event: `Human updated skip_socials to ${updatedTicket.skip_socials}`,
        timestamp: Date.now()
      });
    }
    if (payload.skip_image !== undefined && !!payload.skip_image !== !!ticket.skip_image) {
      updatedTicket.skip_image = !!payload.skip_image;
      updatedTicket.history.push({
        event: `Human updated skip_image to ${updatedTicket.skip_image}`,
        timestamp: Date.now()
      });
    }

    // Log changes to tags
    if (payload.tags !== undefined) {
      const oldTags = ticket.tags || [];
      const newTags = payload.tags;
      if (JSON.stringify(oldTags) !== JSON.stringify(newTags)) {
          updatedTicket.history.push({
              event: `Human updated tags to: ${Array.isArray(newTags) ? newTags.join(', ') : newTags}`,
              timestamp: Date.now()
          });
      }
    }

    await saveTicket(updatedTicket);
  }

  return json({ success: true });
}
