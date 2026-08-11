import { useState } from 'react';
import { Button } from '@mui/material';
import { Download as DownloadIcon } from '@mui/icons-material';
import { projectsApi } from '../../api/projects';
import { useAlert } from '../../context/AlertContext';
import { getErrorMessage } from '../../api/client';

interface ExportEventsButtonProps {
  projectId: string;
}

export default function ExportEventsButton({ projectId }: ExportEventsButtonProps) {
  const [exporting, setExporting] = useState(false);
  const { showError } = useAlert();

  const handleExport = async () => {
    setExporting(true);
    try {
      const response = await projectsApi.exportEvents(projectId);
      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${projectId}_events_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setExporting(false);
    }
  };

  return (
    <Button
      variant="outlined"
      size="small"
      startIcon={<DownloadIcon />}
      onClick={handleExport}
      disabled={exporting}
    >
      {exporting ? 'Preparing...' : 'Download Excel'}
    </Button>
  );
}
