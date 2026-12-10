module Ram (
    input wire clk,
    input wire we,
    input wire [7:0] waddr,
    input wire [7:0] wdata,
    input wire [7:0] raddr,
    output reg [7:0] rdata
);
    reg [7:0] ram [0:255];
    always @(posedge clk) begin
        if (we) ram[waddr] <= wdata;
        rdata <= ram[raddr];
    end
endmodule
