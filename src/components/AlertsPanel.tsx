import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { 
  AlertTriangle, 
  AlertCircle, 
  Info, 
  CheckCircle,
  DollarSign,
  Calendar,
  TrendingDown,
  Bell,
  X
} from 'lucide-react';

interface UserAlert {
  alert_type: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'error' | 'success';
  data: any;
}

interface AlertsPanelProps {
  className?: string;
}

const AlertsPanel: React.FC<AlertsPanelProps> = ({ className = '' }) => {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<UserAlert[]>([]);
  const [loading, setLoading] = useState(false);
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([]);

  useEffect(() => {
    if (user) {
      loadAlerts();
      // Reload alerts every 5 minutes
      const interval = setInterval(loadAlerts, 5 * 60 * 1000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const loadAlerts = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .rpc('get_user_alerts', { user_uuid: user?.id });

      if (error) throw error;
      
      setAlerts(data || []);
    } catch (error: any) {
      console.error('Erro ao carregar alertas:', error);
    } finally {
      setLoading(false);
    }
  };

  const processRecurringTransactions = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .rpc('process_recurring_transactions');

      if (error) throw error;
      
      if (data > 0) {
        alert(`${data} transação(ões) recorrente(s) processada(s) com sucesso!`);
        // Reload alerts after processing
        setTimeout(loadAlerts, 1000);
      } else {
        alert('Nenhuma transação recorrente para processar no momento.');
      }
    } catch (error: any) {
      console.error('Erro ao processar transações recorrentes:', error);
      alert('Erro ao processar transações recorrentes: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const dismissAlert = (alertType: string) => {
    setDismissedAlerts(prev => [...prev, alertType]);
  };

  const getAlertIcon = (severity: string) => {
    switch (severity) {
      case 'error':
        return <AlertTriangle className="h-4 w-4" />;
      case 'warning':
        return <AlertCircle className="h-4 w-4" />;
      case 'info':
        return <Info className="h-4 w-4" />;
      case 'success':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <Bell className="h-4 w-4" />;
    }
  };

  const getAlertVariant = (severity: string) => {
    switch (severity) {
      case 'error':
        return 'destructive';
      case 'warning':
        return 'default';
      case 'info':
        return 'default';
      case 'success':
        return 'default';
      default:
        return 'default';
    }
  };

  const getAlertColor = (severity: string) => {
    switch (severity) {
      case 'error':
        return 'text-red-600 border-red-200 bg-red-50';
      case 'warning':
        return 'text-yellow-600 border-yellow-200 bg-yellow-50';
      case 'info':
        return 'text-blue-600 border-blue-200 bg-blue-50';
      case 'success':
        return 'text-green-600 border-green-200 bg-green-50';
      default:
        return 'text-gray-600 border-gray-200 bg-gray-50';
    }
  };

  const visibleAlerts = alerts.filter(alert => !dismissedAlerts.includes(alert.alert_type));

  if (loading && alerts.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Bell className="h-5 w-5" />
            <span>Alertas e Notificações</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            <span className="ml-2 text-sm text-gray-600">Carregando alertas...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <Bell className="h-5 w-5" />
            <span>Alertas e Notificações</span>
            {visibleAlerts.length > 0 && (
              <Badge variant="secondary">{visibleAlerts.length}</Badge>
            )}
          </CardTitle>
          <div className="flex space-x-2">
            <Button
              size="sm"
              variant="outline"
              onClick={loadAlerts}
              disabled={loading}
            >
              Atualizar
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={processRecurringTransactions}
              disabled={loading}
            >
              Processar Recorrentes
            </Button>
          </div>
        </div>
        <CardDescription>
          Acompanhe seu saldo, despesas futuras e transações recorrentes
        </CardDescription>
      </CardHeader>
      <CardContent>
        {visibleAlerts.length === 0 ? (
          <div className="text-center py-8">
            <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
            <p className="text-gray-500">Tudo certo!</p>
            <p className="text-sm text-gray-400">Nenhum alerta no momento</p>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleAlerts.map((alert, index) => (
              <Alert key={`${alert.alert_type}-${index}`} className={getAlertColor(alert.severity)}>
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-2">
                    {getAlertIcon(alert.severity)}
                    <div className="flex-1">
                      <AlertTitle className="text-sm font-medium">
                        {alert.title}
                      </AlertTitle>
                      <AlertDescription className="text-sm mt-1">
                        {alert.message}
                      </AlertDescription>
                      
                      {/* Additional info based on alert type */}
                      {alert.alert_type === 'low_balance' && alert.data?.balance && (
                        <div className="mt-2 p-2 bg-white bg-opacity-50 rounded text-xs">
                          <div className="flex items-center space-x-1">
                            <DollarSign className="h-3 w-3" />
                            <span>Saldo atual: R$ {Number(alert.data.balance).toFixed(2)}</span>
                          </div>
                        </div>
                      )}
                      
                      {alert.alert_type === 'insufficient_funds' && (
                        <div className="mt-2 p-2 bg-white bg-opacity-50 rounded text-xs space-y-1">
                          <div className="flex items-center space-x-1">
                            <DollarSign className="h-3 w-3" />
                            <span>Saldo: R$ {Number(alert.data.balance).toFixed(2)}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <TrendingDown className="h-3 w-3" />
                            <span>Despesas futuras: R$ {Number(alert.data.upcoming_expenses).toFixed(2)}</span>
                          </div>
                        </div>
                      )}
                      
                      {alert.alert_type === 'upcoming_recurring' && (
                        <div className="mt-2 p-2 bg-white bg-opacity-50 rounded text-xs">
                          <div className="flex items-center space-x-1">
                            <Calendar className="h-3 w-3" />
                            <span>
                              {alert.data.days_until === 1 ? 'Amanhã' : `Em ${alert.data.days_until} dias`}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => dismissAlert(alert.alert_type)}
                    className="h-6 w-6 p-0 hover:bg-white hover:bg-opacity-50"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </Alert>
            ))}
          </div>
        )}
        
        {/* Quick Actions */}
        {visibleAlerts.some(alert => alert.alert_type === 'upcoming_recurring') && (
          <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-sm text-blue-800 mb-2">
              <Info className="h-4 w-4 inline mr-1" />
              Você tem transações recorrentes próximas do vencimento.
            </p>
            <Button
              size="sm"
              onClick={processRecurringTransactions}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Processar Agora
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AlertsPanel;