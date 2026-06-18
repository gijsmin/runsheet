import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";

const meta = {
  title: "UI/Primitives/Table",
  component: Table,
  parameters: {
    layout: "padded",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Table>;

export default meta;

type Story = StoryObj<typeof meta>;

type AttendeeRow = {
  name: string;
  status: string;
  tickets: number;
  amount: string;
};

const attendees: AttendeeRow[] = [
  { name: "Amara Okafor", status: "Approved", tickets: 2, amount: "$240.00" },
  { name: "Lars Eriksen", status: "Pending", tickets: 1, amount: "$120.00" },
  { name: "Priya Nair", status: "Checked in", tickets: 4, amount: "$480.00" },
  { name: "Diego Fuentes", status: "Declined", tickets: 1, amount: "$0.00" },
];

export const AttendeeRoster: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Attendee</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Tickets</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {attendees.map((attendee) => (
          <TableRow key={attendee.name}>
            <TableCell className="font-medium">{attendee.name}</TableCell>
            <TableCell className="text-muted-foreground">
              {attendee.status}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {attendee.tickets}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {attendee.amount}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

export const WithCaptionAndFooter: Story = {
  render: () => (
    <Table>
      <TableCaption>Ticket sales for Summit Night 2026.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Attendee</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Tickets</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {attendees.map((attendee) => (
          <TableRow key={attendee.name}>
            <TableCell className="font-medium">{attendee.name}</TableCell>
            <TableCell className="text-muted-foreground">
              {attendee.status}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {attendee.tickets}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {attendee.amount}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={2}>Total</TableCell>
          <TableCell className="text-right tabular-nums">8</TableCell>
          <TableCell className="text-right tabular-nums">$840.00</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  ),
};

export const SelectedRow: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Attendee</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Tickets</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {attendees.map((attendee, index) => (
          <TableRow
            key={attendee.name}
            data-state={index === 2 ? "selected" : undefined}
          >
            <TableCell className="font-medium">{attendee.name}</TableCell>
            <TableCell className="text-muted-foreground">
              {attendee.status}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {attendee.tickets}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {attendee.amount}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};
